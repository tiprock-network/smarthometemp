import { Gpio } from "pigpio"
import dhtt2Sensor from 'node-dht-sensor'
import 'colors'
import 'dotenv/config'

//Azure Cloud Connection Libraries
import { clientFromConnectionString } from 'azure-iot-device-http'
import msg from 'azure-iot-device'
const { Message } = msg

//Azure IoT Hub Credentials
const IOTHUB_DEVICE_CONNECTION_STRING = process.env.IOTHUB_DEVICE_CONNECTION_STRING

//connection string
const connectionString = `${IOTHUB_DEVICE_CONNECTION_STRING}`

//client instance of a client
const client = clientFromConnectionString(connectionString)

// Flag to track connection status
let isConnected = false;

// Callback to handle connection and incoming messages
const connectCallback = (err) => {
  if (err) {
    console.error('Could not connect: ' + err)
  } else {
    console.log('Client connected')
    isConnected = true;

    client.on('message', (msg) => {
      console.log('Received message:', msg.getData())
      client.complete(msg, () => {
        console.log('Message completed')
      });
    });
  }
}

//Open the connection and invoke the callback
client.open(connectCallback)


//define LED lights
const yellowLED = new Gpio(27, {mode: Gpio.OUTPUT})
const blueLED = new Gpio(17, {mode: Gpio.OUTPUT})

//buzzer
const buzzer = new Gpio(18, {mode: Gpio.OUTPUT})

//bring in the motor
const servo9gMotor = new Gpio(16, {mode: Gpio.OUTPUT})

//buzzer helper functions
//start buzzing (for passive buzzer)
function startBuzz(frequency = 2000, dutyCycle = 500000) {
  // frequency in Hz, dutyCycle in range 0–1,000,000 (50% = 500000)
  buzzer.hardwarePwmWrite(frequency, dutyCycle);
  console.log("Buzzer ON".magenta);
}

// Helper: stop buzzing
function stopBuzz() {
  buzzer.hardwarePwmWrite(0, 0);
  console.log("Buzzer OFF".magenta);
}

let beeping = false;
let beepInterval;

function startBeeping(frequency = 2000, duty = 500000, onTime = 500, offTime = 500) {
  if (beeping) return;
  beeping = true;
  
  beepInterval = setInterval(() => {
    buzzer.hardwarePwmWrite(frequency, duty);
    setTimeout(() => buzzer.hardwarePwmWrite(0, 0), onTime);
  }, onTime + offTime);
  
  console.log("Beeping started...");
}

function stopBeeping() {
  clearInterval(beepInterval);
  buzzer.hardwarePwmWrite(0, 0);
  beeping = false;
  console.log("Beeping stopped.");
}

//control the motor
let motorMoving = false;
// Servo control (simple open-close)
function openWindowWithMotor() {
  if (motorMoving) return;
  motorMoving = true;

  console.log("Opening window...");
  servo9gMotor.servoWrite(2000); // open position

  setTimeout(() => {
    console.log("Partially closing window 10 min...");
    servo9gMotor.servoWrite(1700); // close after 10s for simulation of 10 seconds
    motorMoving = false;
  }, 10000);

}

function closeWindowWithMotor() {
  if (motorMoving) return;
  motorMoving = true;

  setTimeout(() => {
    console.log("Closing window...");
    servo9gMotor.servoWrite(1000); // close after 3s
    motorMoving = false;
  }, 3000);
}


//last temp --- to detect change
let lastTemp = 23 // the one we initially set

//temperature readings at 2s
setInterval(() => {
    dhtt2Sensor.read(22,22, (error, temp, humidity) => {
        
        if(!error){
            //declare error and exit
            console.log(`Read temperature/humidity:`.white)
            console.log('----------------------------------------')
            console.log(`Last Temp: ${lastTemp}`.yellow)
            console.log(`Temp. ${temp.toFixed(2)} : , Humidity: ${humidity.toFixed(2)}\n`.blue)
            // Buzz for 5 seconds each time
            /*startBuzz(2000)
            setTimeout(stopBuzz, 5000)*/

            //message for cloud
            let message = {
              temperature: temp,
              humidity: humidity
            }
            
            //check last temperature and flicker lights
            //increased?
            if(temp>lastTemp){
                console.log(`Temp. Status: High`.gray)
                yellowLED.digitalWrite(1)
                blueLED.digitalWrite(0)
                //update temperature value
                lastTemp = temp
                //when temp increases

                //finally open the window
                openWindowWithMotor()
                //beep
                startBeeping()

                
                
            }else if(temp<lastTemp){
                console.log(`Temp. Status: Low`.gray)
                yellowLED.digitalWrite(0)
                blueLED.digitalWrite(1)
                lastTemp = temp

                //close the window, it's cold
                closeWindowWithMotor()

                //buzz
                startBuzz()
                
            }else{
                console.log(`Temp. Status: OK`.gray)
                yellowLED.digitalWrite(0)
                blueLED.digitalWrite(0)
                stopBeeping()
                stopBuzz()
            }

            //send data to the cloud
            //Azure IoT Hub
            if (isConnected){
              const cloudMsgStringified = new Message(JSON.stringify(message))
              //send message
              client.sendEvent(cloudMsgStringified, (err) => {
                if(err){
                  console.log(`Error Occurred [Azure IoT - Send]: ${err.toString()}`.red)
                }

                //on successfully sending the data
                console.log('Data sent successfully.'.green)
              })
            }

        }else{
            console.log(`Error: ${error}\n`.red)
        }


    })
},12000)



//cleaning up
function cleanupAndExit() {
  console.log("Cleaning up GPIO and exiting...")

  yellowLED.digitalWrite(0)
  blueLED.digitalWrite(0)
  buzzer.digitalWrite(0)
  servo9gMotor.servoWrite(0)
  stopBuzz()
  stopBeeping()
  process.exit()
}

process.on('SIGINT', cleanupAndExit)   // Ctrl+C
process.on('SIGTERM', cleanupAndExit) // kill command


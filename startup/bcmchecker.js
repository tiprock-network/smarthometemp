import fs from 'fs'
import 'colors'
import { exit } from 'process'

const dirName = 'bcm2835-1.69'
const latestBCMv = 69
//error handling with check for folder
try{
    //check if folder exists
    if(!fs.existsSync(dirName)){
        throw new Error(`Server can't start before installing the following:\n
            - Unzipping bcm2835-1.xx.tar.gz, if you don't have this download it from here: http://www.airspayce.com/mikem/bcm2835/bcm2835-1.${latestBCMv}.tar.gz
            `)
    }

    //confirm directory exists
    console.log(`✅ BCM file version 1.69 confirmed.`.green)
}catch(error){
    console.log(`${error}`.red)
    exit()
}
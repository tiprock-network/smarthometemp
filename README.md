### Download BCM2835 for DHT22 Sensors

After downloading, unzip the compressessed folder.

```bash
wget http://www.airspayce.com/mikem/bcm2835/bcm2835-1.XX.tar.gz
```

Unzip

```bash
tar zxvf bcm2835-1.69.tar.gz
```

Configure

Linux:

```bash
cd bcm2835-1.xx
./configure
make
sudo make check
sudo make install
```

### To Run:

```bash
npm start
```

In Linux use:

```bash
sudo npm start
```
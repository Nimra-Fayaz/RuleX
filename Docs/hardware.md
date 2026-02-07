# Hardware Selection & Connectivity Validation
## 1.  IoT Devboard
The project uses an ESP32 development board as the main IoT controller.  
IT has built-in Wi-Fi capability, BLE support, sufficient processing power, and good support for rapid prototyping and local network communication.

## 2. Selected Sensors and Actuators
The following hardware components are available on the Dev board:

- **PIR Sensor**: Used for human presence detection.
- **Temperature & Humidity Sensor**: Used for environmental monitoring and periodic data logging in the CSV file.
- **CO₂ Sensor**: Used to measure air quality.
- **Luminosity Sensor**: Used to detect ambient light levels.
- **WS2812 RGB LED / LEDs**: Used as visual actuators to represent system actions (e.g., heating on/off).
- - **128x64 OLED Display**: Used to display real-time sensor readings and system status locally.

These sensors allow implementation of the required condition → action rules defined in the project specification.

## 3. Mapping Hardware to Project Rules
The hardware supports the following example rules as per the initial project description:

- *Presence detected* → PIR sensor triggers action.
- *No presence detected for 1 hour* → PIR inactivity over time.
- *Every 10 minutes* → Periodic temperature measurement and storage.

## 4. Network Connectivity
The ESP32 connects to the middleware running on a local machine using Wi-Fi.  
The communication is designed to work over the local network, ensuring low latency and no dependency on external cloud services.

Possible communication approaches include:
- HTTP-based REST communication
- MQTT-based message exchange

The final protocol choice will be validated in later sprints.

## 5. Initial Validation Status
During initial testing, some issues were faced:

- Library compatibility issues for the OLED and CO₂ sensor were resolved after discussion with Prof. Maxim, gathering the appropriate libraries, and updating the ESP32 firmware.  
- A few unsoldered jacks on the board were soldered to ensure proper connections.  

After resolving these issues, the following components were successfully tested:  
- OLED display  
- CO₂ sensor  
- Temperature & Humidity sensor  
- Luminosity sensor  

**PIR Sensor:** The PIR sensor has been tested both in the lab and on the ESP32. It is **not behaving properly**, giving random or delayed motion detection signals. Investigation is ongoing. Possible causes being considered include:
- Sensitivity settings or jumper misconfiguration on the sensor board
- Interference from ambient heat sources or light
- Wiring issues or unstable power supply


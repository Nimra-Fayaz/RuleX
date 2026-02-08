# Hardware Selection & Connectivity Validation

## 1. Context

This document describes the **initial hardware selection and connectivity validation** performed during the **first Scrum iteration** of the project. At this stage, the focus is on **selecting suitable sensors**, **basic integration**, and **early validation** to support the planned rule-based system.  
Hardware behavior and configuration will be further refined in subsequent sprints.

## 2. IoT Devboard

The project uses an **ESP32 development board** as the main IoT controller. It was selected due to:

- Built-in Wi-Fi/BLE support for local network communication
- Sufficient processing power for sensor handling

## 3. Selected Sensors and Actuators (Planned Usage)

The following sensors and actuators are selected for use in this iteration and upcoming sprints:

- **PIR Sensor**  
  Intended for human presence detection to trigger presence-based rules.

- **Temperature & Humidity Sensor**  
  Intended for environmental monitoring and periodic data logging (e.g., every 10 minutes).

- **CO₂ Sensor**  
  Intended for indoor air quality measurement and threshold-based actions.

- **Luminosity Sensor**  
  Intended to detect ambient light levels and support lighting-related rules.

- **WS2812 RGB LED(s)**  
  Intended as visual actuators to represent system states or actions (e.g., heating on/off).

- **128×64 OLED Display**  
  Intended to display real-time sensor values and system status locally.

These components are selected to support the **condition → action** rules defined in the project specification.

## 4. Mapping Hardware to Planned Project Rules

Based on the initial project requirements, the selected hardware supports rules such as:

- *Presence detected* → PIR sensor triggers an action  
- *No presence detected for 1 hour* → turn off the radiator 
- *Every 10 minutes* → Periodic temperature measurement and storage to CSV

These mappings are conceptual at this stage and will be fully implemented and validated in later iterations.

## 5. Network Connectivity (Initial Design)

The ESP32 is designed to connect to the middleware running on a local machine using **Wi-Fi**.  
The communication is intended to operate entirely within the local network to ensure. Planned communication approaches include:

- HTTP-based between sensor and middleware
- MQTT-based message exchange between middleware and heating system

## 6. Initial Validation Status

During early hardware validation, the following issues were encountered and addressed:

- Library compatibility issues for the OLED display and CO₂ sensor were resolved after discussion with **Prof. Maxim**, identifying suitable libraries, and updating the ESP32 firmware.
- Some unsoldered jacks on the board were soldered to ensure stable electrical connections.

Following these fixes, the following components were **successfully tested at a basic level**:

- OLED display  
- CO₂ sensor (with Temperature & Humidity sensing capability) 
- PIR sensor
- Luminosity sensor  

### PIR Sensor (Ongoing Investigation)

The **PIR sensor** has been tested both independently and when connected to the ESP32.  
At this stage, it is **not behaving reliably**, showing random or delayed motion detection signals.

Potential causes currently under investigation include:

- Sensitivity configuration problems or harware malfunction 
- Interference from ambient heat sources or lighting  
- Wiring issues or unstable power supply  


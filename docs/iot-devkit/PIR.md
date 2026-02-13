# PIR.md  
# PIR Sensor Integration – Hardware Validation & PCB Trace Bypass

## Overview

This document describes the integration of a PIR motion sensor with the Adafruit HUZZAH32 – ESP32 Feather, including hardware defect identification, electrical instability analysis, and implemented bypass solutions.

The focus of this validation was to ensure:

- Stable power delivery  
- Clean digital signal path  
- Reliable motion detection  
- Safe ESP32 boot behavior  

---

# 1. Lab Testing Scenarios

---

## Scenario #1: External Power Validation

### Objective

Verify PIR sensor functionality independently of PCB and ESP32. 

### Setup

- PIR powered using regulated external 5V supply
- Output measured directly with multimeter
- Motion introduced manually

### Observations

- Stable HIGH/LOW switching
- No oscillation
- Sensor confirmed healthy

### External Supply with motion

![External Power Validation](images/powersupply_test_motion.jpeg)


### External Supply without motion

![External Power Validation](images/powersupply_test_no_motion.jpeg)
---

## Scenario #2: Standalone ESP32 Integration 

### Objective

Validated via a standalone ESP32 board with no other sensors and GPIOs.

### Setup

- PIR VCC → ESP32 VBUS (5V)
- PIR GND → ESP32 GND
- PIR OUT → Direct jumper → GPIO 12
- voltage testing through multimeter 

### Observations

- Stable motion detection
- No rapid toggling
- stable 3.3V

### Standalone ESP32 Integration with motion
![Standalone ESP32 Integration](images/with_esp32_motion.jpeg)   

### Standalone ESP32 Integration without motion
![Standalone ESP32 Integration](images/with_esp32_no_motion.jpeg)   

# 2. Hardware Issue: PCB Trace Defects

During the Hardware Selection & Connectivity Validation phase, physical defects were identified in the custom/lab PCB.

---

## 2.1 Broken GPIO Traces

I tested three PCB samples from the lab and for all:

- GPIO 12 was defective.

### Observed Effects

- No signal propagation
- Floating digital input
- Unstable motion readings

Continuity testing confirmed open traces between ESP32 GPIO 12 and connector pads.

---

## 2.2 Power Instability on 3.3V Rail

The PIR sensor was initially powered from the 3.3V rail.

### Technical Analysis

- ESP-WROOM-32 typical current draw: ~200mA–250mA
- PIR sensor includes internal amplifier and regulator
- Onboard 3.3V regulator experienced voltage drop under load

### Resulting Issues

- Rapid HIGH/LOW toggling
- False motion triggers

The ESP32 entered a loop:

Detected → Clear → Detected → Clear  
(without physical movement)

---

# 3. Implemented Hardware Solutions

## 3.1 Physical PCB Trace Bypass

To resolve defective PCB routing:

- A direct jumper wire was connected:
  - PIR OUT → ESP32 GPIO 12

This bypassed the broken PCB trace entirely.

### Result

- Clean digital signal path restored
- Stable GPIO input readings
- No floating logic

---

## 3.2 Migration to 5V (VBUS) Power

The PIR sensor VCC was moved from 3.3V to VBUS (USB 5V).

### Why VBUS?

- Provides stable 4.9V–5V directly from USB
- Allows PIR internal regulator to operate correctly

### Result

- No voltage fluctuation
- Stable HIGH/LOW transitions


### Broken GPIO bypass jumpers
![Broken GPIO bypass jumpers](images/broken_GPIO_bypass_jumpers.jpeg)

---


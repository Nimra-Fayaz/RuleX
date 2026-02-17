import uasyncio as asyncio
import time
import gc
from machine import Pin
from wifi_connect import connect_wifi
from config import RETRY_DELAY
from sensors import TemperatureSensor
from rules import check_rules, rules_list
from shared import set_temperature
import server 

led = Pin(13, Pin.OUT)

def initialize_system():
    """Connects to Wi-Fi with retry."""
    while not connect_wifi():
        print(f"Retrying Wi-Fi in {RETRY_DELAY} seconds...")
        time.sleep(RETRY_DELAY)

async def sensor_loop(temp_sensor):
    """Continuously read temperature and execute LED action based on rules."""
    prev_rule_count = 0

    while True:
        temp = temp_sensor.read_temperature()
        if temp is not None:
            set_temperature(temp)
            
            # Evaluate rules
            actions = check_rules({"temperature": temp})
            
            # Execute Actions
            if actions:
                # We check the returned actions list for our keywords
                if "turn_on_led" in actions:
                    led.value(1)
                if "turn_off_led" in actions:
                    led.value(0)
                
                # Temperary for debugging
                print(f"Temp: {temp}C | Actions: {actions}")
        
        # Monitor rule updates
        if len(rules_list) != prev_rule_count:
            print(f"New rule set applied. Count: {len(rules_list)}")
            prev_rule_count = len(rules_list)

        # 0.5s provides a good balance between responsiveness and CPU usage
        await asyncio.sleep(0.5)

async def main_async():
    """Main async task manager."""
    temp_sensor = TemperatureSensor()

    # Start the HTTP server task
    asyncio.create_task(server.start_server()) 
    # Start the sensor/logic task
    asyncio.create_task(sensor_loop(temp_sensor))

    # Clean up memory every second to keep the server stable
    while True:
        gc.collect()
        await asyncio.sleep(1)

def main():
    initialize_system()
    try:
        asyncio.run(main_async())
    except KeyboardInterrupt:
        print("System stopped by user.")
        led.value(0)
    except Exception as e:
        print(f"Critical Error: {e}")

if __name__ == "__main__":
    main()
from machine import Pin, SoftI2C
from lib.scd4x import SCD4X
import time

class TemperatureSensor:
    """Handles reading temperature and humidity from SCD4x sensor."""

    def __init__(self, scl_pin=22, sda_pin=23, freq=400000):
        self.i2c = SoftI2C(scl=Pin(scl_pin), sda=Pin(sda_pin), freq=freq)
        self.sensor = SCD4X(self.i2c)
        self.sensor.start_periodic_measurement()
        time.sleep(5)  # small delay for sensors 

    def read_temperature(self):
        """Returns the current temperature in °C."""
        try:
            return self.sensor.temperature
        except Exception as e:
            print(f"Temp read error: {e}")
            return None

    def read_humidity(self):
        """Returns the current relative humidity in %."""
        try:
            return self.sensor.relative_humidity
        except Exception as e:
            print(f"Humidity read error: {e}")
            return None


class PIRSensor:
    """PIR sensor with motion memory buffer."""

    def __init__(self, pin_no=12, motion_memory=10):
        """
        Args:
            pin_no: GPIO pin number of the Data pin of PIR sensor
            motion_memory: seconds to remember the last motion
        """
        self.pin = Pin(pin_no, Pin.IN)
        self.motion_memory = motion_memory  # seconds
        self.last_motion_time = 0  # timestamp of last detected motion

        # Attach interrupt for rising and falling edges for motion detection
        self.pin.irq(trigger=Pin.IRQ_RISING | Pin.IRQ_FALLING,
                     handler=self._handle_motion)

    def _handle_motion(self, pin):
        """Interrupt handler: record motion timestamp on HIGH signal."""
        if self.pin.value() == 1:
            self.last_motion_time = time.time()

    def get_presence(self):
        """
        Send 1 for motion and 0 for no motion.
        """
        current_time = time.time()
        if current_time - self.last_motion_time < self.motion_memory:
            return 1
        return 0

from machine import Pin, SoftI2C
from lib.scd4x import SCD4X
import time

class TemperatureSensor:
    """Handles reading temperature from SCD4x sensor."""

    def __init__(self, scl_pin=22, sda_pin=23, freq=400000):
        self.i2c = SoftI2C(scl=Pin(scl_pin), sda=Pin(sda_pin), freq=freq)
        self.sensor = SCD4X(self.i2c)
        self.sensor.start_periodic_measurement()
        time.sleep(5)  # Warm-up time

    def read_temperature(self):
        """Returns the current temperature in °C."""
        temp = self.sensor.temperature
        return temp

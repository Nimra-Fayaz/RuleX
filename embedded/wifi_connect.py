import network
import time
from config import WIFI_SSID, WIFI_PASSWORD

def connect_wifi():
    wlan = network.WLAN(network.STA_IF)
    wlan.active(True)
    
    if wlan.isconnected():
        print("Connected Wi-Fi SSID:", wlan.config('essid'))
        print("Already connected to Wi-Fi")
        print("IP Address:", wlan.ifconfig()[0])
        return True

    print(f"Connecting to Wi-Fi '{WIFI_SSID}'...", end="")
    wlan.connect(WIFI_SSID, WIFI_PASSWORD)

    timeout = 10  # seconds
    for _ in range(timeout):
        if wlan.isconnected():
            print("\nConnected successfully!")
            print("IP Address:", wlan.ifconfig()[0])
            return True
        print(".", end="")
        time.sleep(1)

    print("\nConnection Failed!")
    return False

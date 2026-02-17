# shared.py

current_temperature = None

def set_temperature(value):
    global current_temperature
    current_temperature = value

def get_temperature():
    return current_temperature

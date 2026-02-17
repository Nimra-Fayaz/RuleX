"""
rules.py - Logic for evaluating IoT conditions
"""

# In-memory storage for active rules
rules_list = []

def add_rule(rule):
    """Add a new rule to the list."""
    rules_list.append(rule)

def clear_rules():
    """Clears all rules."""
    rules_list.clear()

def check_rules(sensor_data):
    """
    Evaluate all rules against sensor_data.
    sensor_data example: {"temperature": 28.5}
    """
    actions = []

    for rule in rules_list:
        sensor = rule.get("sensor")
        cond = rule.get("condition")
        val = rule.get("value")
        action = rule.get("action")

        # Skip if sensor data for this rule isn't available
        if sensor not in sensor_data:
            continue

        try:
            # Cast both to float to prevent TypeError: '<' not supported between 'str' and 'int'
            sensor_val = float(sensor_data[sensor])
            threshold = float(val)
            
            if cond == ">" and sensor_val > threshold:
                actions.append(action)
            elif cond == "<" and sensor_val < threshold:
                actions.append(action)
            elif cond == ">=" and sensor_val >= threshold:
                actions.append(action)
            elif cond == "<=" and sensor_val <= threshold:
                actions.append(action)
            elif cond == "==" and sensor_val == threshold:
                actions.append(action)
        except (ValueError, TypeError):
            # If data is corrupted or not a number, skip this rule
            continue

    return actions
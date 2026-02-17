# server.py
"""
HTTP server for ESP32 (MicroPython)
Receives JSON rules via POST and updates in-memory rules_list.
Receives GET and sends json respone.
"""

import uasyncio as asyncio
import ujson as json
from rules import add_rule, clear_rules, rules_list
from shared import get_temperature

HOST = "0.0.0.0"
PORT = 80

async def handle_client(reader, writer):
    try:
        # Read the Request Line
        line = await reader.readline()
        if not line:
            return
        
        parts = line.decode().split()
        if len(parts) < 2:
            return
            
        method, path = parts[0], parts[1]
        content_length = 0
        
        while True:
            h_line = await reader.readline()
            if h_line == b"\r\n" or h_line == b"":
                break
            if b"Content-Length" in h_line:
                content_length = int(h_line.decode().split(":")[1].strip())

        # Handle the Data
        response_body = ""
        
        if method == "GET" and path == "/temperature":
            temp = get_temperature()
            response_body = json.dumps({"status": "success", "temp": temp})
        
        elif method == "POST":
            # Read the JSON body based on the header length
            if content_length > 0:
                body = await reader.read(content_length)
                try:
                    new_rules = json.loads(body)
                    
                    # Update the shared rules_list
                    clear_rules()
                    for r in new_rules:
                        add_rule(r)
                    
                    print(f"Rules updated! Total rules: {len(new_rules)}")
                    response_body = json.dumps({
                        "status": "success", 
                        "message": f"Updated {len(new_rules)} rules"
                    })
                except Exception as e:
                    print(f"JSON Error: {e}")
                    response_body = json.dumps({"status": "error", "message": "Invalid JSON format"})
            else:
                response_body = json.dumps({"status": "error", "message": "No data received"})
        else:
            response_body = json.dumps({"status": "not_found"})

        response = (
            "HTTP/1.1 200 OK\r\n"
            "Content-Type: application/json\r\n"
            "Content-Length: {}\r\n"
            "Connection: close\r\n"
            "\r\n"
            "{}"
        ).format(len(response_body), response_body)


        writer.write(response.encode("utf-8"))
        await writer.drain()
        await asyncio.sleep(0.1) # Give the hardware a tiny breath to flush the buffer
        
    except Exception as e:
        print(f"Server Error: {e}")
    finally:
        try:
            await writer.aclose()
        except:
            pass

async def start_server():
    server = await asyncio.start_server(handle_client, HOST, PORT)
    print(f"HTTP Rule Server running on {HOST}:{PORT}")
    return server

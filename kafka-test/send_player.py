#!/usr/bin/env python3
import pika
import sys
import json

def usage():
    print("Usage:")
    print('  python cli.py add "Player Name"')
    print("  python cli.py process")
    sys.exit(1)

if len(sys.argv) < 2:
    usage()

command = sys.argv[1]

connection = pika.BlockingConnection(
    pika.ConnectionParameters(host="localhost")
)
channel = connection.channel()

# ensure infra exists
channel.queue_declare(queue="player_tasks", durable=False)
channel.queue_declare(queue="control", durable=False)

# ---------------- ADD PLAYER ----------------
if command == "add":
    if len(sys.argv) < 3:
        usage()

    player_name = " ".join(sys.argv[2:])

    msg = {
        "type": "player",
        "name": player_name
    }

    channel.basic_publish(
        exchange="",
        routing_key="player_tasks",
        body=json.dumps(msg),
        properties=pika.BasicProperties(
            delivery_mode=2
        )
    )

    print(f"[+] Player added: {player_name}")

# ---------------- PROCESS ----------------
elif command == "process":
    msg = {
        "type": "process"
    }

    channel.basic_publish(
        exchange="",
        routing_key="control",
        body=json.dumps(msg)
    )

    print("[!] Process command sent")

else:
    usage()

connection.close()

#!/usr/bin/env python3
import pika
import sys
import json
import uuid

if len(sys.argv) != 2:
    print("Usage:")
    print("  python send.py <number>")
    print("  python send.py sum")
    sys.exit(1)

arg = sys.argv[1]

connection = pika.BlockingConnection(
    pika.ConnectionParameters(host='localhost')
)
channel = connection.channel()
channel.queue_declare(queue='dummy_scraper')

# ---------- TASK ----------
if arg != "sum":
    try:
        value = int(arg)
    except ValueError:
        print("Argument must be an integer or 'sum'")
        sys.exit(1)

    msg = {
        "type": "task",
        "value": value
    }

    channel.basic_publish(
        exchange='',
        routing_key='dummy_scraper',
        body=json.dumps(msg)
    )

    print(f"[+] Enqueued task: {value}")
    connection.close()
    sys.exit(0)

# ---------- SUM (RPC) ----------
result = None
corr_id = str(uuid.uuid4())

# create temporary reply queue
result = None
reply_queue = channel.queue_declare(queue='', exclusive=True).method.queue

def on_response(ch, method, props, body):
    global result
    if props.correlation_id == corr_id:
        result = body.decode()

channel.basic_consume(
    queue=reply_queue,
    on_message_callback=on_response,
    auto_ack=True
)

msg = {
    "type": "sum"
}

channel.basic_publish(
    exchange='',
    routing_key='dummy_scraper',
    properties=pika.BasicProperties(
        reply_to=reply_queue,
        correlation_id=corr_id
    ),
    body=json.dumps(msg)
)

print("[*] Waiting for sum result...")

while result is None:
    connection.process_data_events()

print(f"[✓] Sum = {result}")
connection.close()

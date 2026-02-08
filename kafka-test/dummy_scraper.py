#!/usr/bin/env python3
import pika
import json
import time

connection = pika.BlockingConnection(
    pika.ConnectionParameters(host='localhost')
)
channel = connection.channel()
channel.queue_declare(queue='dummy_scraper')

numbers_buffer = []

def drain_queue(ch):
    print(" [*] Draining remaining queued messages...")
    total = 0
    drained = 0

    while True:
        method, props, body = ch.basic_get(queue='dummy_scraper', auto_ack=True)
        if method is None:
            break

        msg = json.loads(body)
        drained += 1

        if msg["type"] == "task":
            value = msg["value"]
            print(f"     ├─ drained task: {value}")
            total += value
        else:
            print(f"     ├─ ignored message: {msg}")

    print(f" [*] Drained {drained} messages")
    return total

def on_request(ch, method, props, body):
    msg = json.loads(body)

    print(f"\n [>] Received message: {msg}")
    print(f"     delivery_tag={method.delivery_tag}")
    print(f"     correlation_id={props.correlation_id}")
    print(f"     reply_to={props.reply_to}")

    if msg["type"] == "task":
        numbers_buffer.append(msg["value"])
        print(f"     [+] Buffered values: {numbers_buffer}")

        ch.basic_ack(method.delivery_tag)
        return

    if msg["type"] == "sum":
        print(" [!] SUM command received")

        buffered_sum = sum(numbers_buffer)
        print(f"     Buffered sum: {buffered_sum}")
        numbers_buffer.clear()

        drained_sum = drain_queue(ch)

        total = buffered_sum + drained_sum
        print(f" [=] Final total: {total}")

        ch.basic_publish(
            exchange='',
            routing_key=props.reply_to,
            properties=pika.BasicProperties(
                correlation_id=props.correlation_id
            ),
            body=str(total)
        )

        print(" [→] Result sent to client")
        ch.basic_ack(method.delivery_tag)

channel.basic_qos(prefetch_count=1)
channel.basic_consume(queue='dummy_scraper', on_message_callback=on_request)

print(" [x] Server started – waiting for tasks or sum command")
channel.start_consuming()

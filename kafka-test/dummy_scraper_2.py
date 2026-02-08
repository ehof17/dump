import pika
import json
import time

connection = pika.BlockingConnection(pika.ConnectionParameters("localhost"))
channel = connection.channel()

channel.queue_declare(queue="player_tasks")
channel.queue_declare(queue="control")
channel.exchange_declare(exchange="results", exchange_type="fanout")

players_buffer = []

def scrape_player(name):
    print(f" [SCRAPE] {name}")
    time.sleep(1) 
    return {
        "name": name,
        "team": "KC",
        "points": 25.3
    }

def drain_players():
    scraped = []

    while True:
        method, props, body = channel.basic_get("player_tasks", auto_ack=True)
        if method is None:
            break

        msg = json.loads(body)
        if msg["type"] == "player":
            players_buffer.append(msg["name"])

    print(f" [*] Processing {len(players_buffer)} players")

    for name in players_buffer:
        scraped.append(scrape_player(name))

    players_buffer.clear()
    return scraped

def on_control(ch, method, props, body):
    msg = json.loads(body)

    if msg["type"] == "process":
        results = drain_players()

        channel.basic_publish(
            exchange="results",
            routing_key="",
            body=json.dumps({
                "type": "results_ready",
                "data": results
            })
        )

        print(" [✓] Results published")
        ch.basic_ack(method.delivery_tag)

channel.basic_consume(queue="control", on_message_callback=on_control)

print(" [x] Scraper worker running")
channel.start_consuming()

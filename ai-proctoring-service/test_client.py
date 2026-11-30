import asyncio
import base64
from pathlib import Path

import cv2
import websockets


def encode_image(path: str) -> str:
    image = cv2.imread(path)
    ok, encoded = cv2.imencode(".jpg", image)
    if not ok:
        raise RuntimeError("Unable to encode test image")
    return "data:image/jpeg;base64," + base64.b64encode(encoded.tobytes()).decode("ascii")


async def main() -> None:
    image_path = Path("sample.jpg")
    if not image_path.exists():
        print("Place a sample image as sample.jpg in ai-proctoring-service directory")
        return

    ws_url = "ws://localhost:8001/ws/proctor/exam-1/1"
    async with websockets.connect(ws_url, max_size=5_000_000) as ws:
        print(await ws.recv())

        frame_message = {
            "type": "frame",
            "image": encode_image(image_path.as_posix()),
        }
        await ws.send(__import__("json").dumps(frame_message))
        print(await ws.recv())

        event_message = {
            "type": "frontend_event",
            "event": "tab_switch",
            "hidden": True,
        }
        await ws.send(__import__("json").dumps(event_message))
        print(await ws.recv())


if __name__ == "__main__":
    asyncio.run(main())

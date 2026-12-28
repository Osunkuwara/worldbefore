FROM python:3.12-slim

WORKDIR /app
COPY ws_lite.py relay.py ./
COPY web ./web

ENV HOST=0.0.0.0
ENV PORT=8765
EXPOSE 8765

CMD ["python", "relay.py", "--host", "0.0.0.0", "--port", "8765"]

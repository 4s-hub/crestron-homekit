FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3-venv && rm -rf /var/lib/apt/lists/* && python3 -m venv /opt/pdf && /opt/pdf/bin/pip install --no-cache-dir PyMuPDF==1.26.6
ENV PYTHON=/opt/pdf/bin/python PORT=3000
WORKDIR /app
COPY server.mjs certificate.py ./
COPY docs ./docs
USER node
EXPOSE 3000
CMD ["node","server.mjs"]

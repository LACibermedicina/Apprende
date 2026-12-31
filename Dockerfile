FROM python:3.13-alpine
RUN adduser -D -H apprende && mkdir /dados && chown apprende /dados
WORKDIR /app
COPY servidor/app.py servidor/
COPY public/ public/
ENV APPRENDE_DADOS=/dados APPRENDE_BIND=0.0.0.0 APPRENDE_PORTA=8000 PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
USER apprende
VOLUME /dados
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8000/saude || exit 1
CMD ["python", "servidor/app.py", "servir"]

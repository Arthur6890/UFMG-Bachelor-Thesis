#!/bin/sh
# Banco separado para os testes de integração: eles apagam a tabela users a cada teste.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "CREATE DATABASE ${POSTGRES_DB}_test;"

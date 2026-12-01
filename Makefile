.DEFAULT_GOAL := test

.PHONY: test check install

test:
	npm test --prefix forecast

check:
	npm run check --prefix forecast

install:
	npm install --prefix forecast

.DEFAULT_GOAL := test

.PHONY: test check install demo

test:
	npm test --prefix forecast
	npm test --prefix app

check:
	npm run check --prefix forecast

install:
	npm install --prefix forecast

demo:
	npm run dev --prefix app

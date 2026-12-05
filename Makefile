.DEFAULT_GOAL := test

.PHONY: test check install demo hooks

test:
	npm test --prefix forecast
	npm test --prefix app

check:
	npm run check --prefix forecast

install:
	npm install --prefix forecast

demo:
	npm run dev --prefix app

hooks:
	mkdir -p .git/hooks
	ln -sfn ../../.githooks/pre-commit .git/hooks/pre-commit

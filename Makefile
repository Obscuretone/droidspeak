.PHONY: build test test-all spec

build:
	cd Droidspeak && node build.cjs
	node Listen/build.cjs --audio
	python3 -B Listen/export.py

test: build
	mkdir -p output tmp
	cd Droidspeak && node verify.cjs
	node verification/site-check.cjs
	node verification/mood-check.cjs
	node verification/speaker-check.cjs
	node verification/caption-check.cjs

test-all: test
	cd Droidspeak && node check-lexicon.cjs
	node Listen/tests/capture.cjs
	node verification/paired-audio.cjs

spec:
	python3 -B Droidspeak/render-spec.py

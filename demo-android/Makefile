SHELL := /bin/bash

OUT_DIR ?= /Users/abhilash/Documents/gdrive/auth-demo
DEV_AUTH_BASE_URL ?= http://10.0.2.2:4000
PROD_AUTH_BASE_URL ?=

.PHONY: help all dev-debug dev-release prod-debug prod-release

help:
	@echo "Build APKs and move them to $(OUT_DIR) with a timestamp suffix."
	@echo
	@echo "Targets:"
	@echo "  make dev-debug"
	@echo "  make dev-release"
	@echo "  make prod-debug PROD_AUTH_BASE_URL=https://your-prod-host"
	@echo "  make prod-release PROD_AUTH_BASE_URL=https://your-prod-host"
	@echo "  make all PROD_AUTH_BASE_URL=https://your-prod-host"

all: dev-debug dev-release prod-debug prod-release

dev-debug:
	$(call build_apk,DevDebug,-PDEV_AUTH_BASE_URL="$(DEV_AUTH_BASE_URL)",dev/debug,dev-debug)

dev-release:
	$(call build_apk,DevRelease,-PDEV_AUTH_BASE_URL="$(DEV_AUTH_BASE_URL)",dev/release,dev-release)

prod-debug:
	$(call require_prod_url)
	$(call build_apk,ProdDebug,-PPROD_AUTH_BASE_URL="$(PROD_AUTH_BASE_URL)",prod/debug,prod-debug)

prod-release:
	$(call require_prod_url)
	$(call build_apk,ProdRelease,-PPROD_AUTH_BASE_URL="$(PROD_AUTH_BASE_URL)",prod/release,prod-release)

define require_prod_url
	@if [[ -z "$(strip $(PROD_AUTH_BASE_URL))" ]]; then \
		echo "PROD_AUTH_BASE_URL is required for this target."; \
		exit 2; \
	fi
endef

define build_apk
	@set -euo pipefail; \
	./gradlew :app:assemble$(1) $(2); \
	mkdir -p "$(OUT_DIR)"; \
	shopt -s nullglob; \
	apks=(app/build/outputs/apk/$(3)/*.apk); \
	if (( $${#apks[@]} == 0 )); then \
		echo "No APK found in app/build/outputs/apk/$(3)"; \
		exit 1; \
	fi; \
	timestamp="$$(date +%Y%m%d-%H%M%S)"; \
	destination="$(OUT_DIR)/auth-demo-$(4)-$$timestamp.apk"; \
	mv "$${apks[0]}" "$$destination"; \
	echo "Moved $$destination"
endef

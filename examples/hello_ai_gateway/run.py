#!/usr/bin/env python3
"""CloudGuard Zero-Compile External Plugin: 示例 AI 额度网关 (hello_ai_gateway)
Reads ExternalPluginRequest JSON from STDIN (never argv!) and prints ProviderReport JSON to STDOUT.
"""
import json, sys

def main():
    req = json.load(sys.stdin)
    plugin_id = req.get("plugin_id", "hello_ai_gateway")
    accounts = []
    for prof in req.get("profiles", []):
        name = prof.get("name", "default")
        # api_token = prof.get("api_token", "")
        # base_url = prof.get("base_url") or "https://api.example.com/v1"
        # TODO: Query your provider's read-only HTTPS endpoint with urllib.request
        accounts.append({
            "provider": plugin_id,
            "account": name,
            "valid": True,
            "default_region": "global",
            "vms": [
                {
                    "provider": plugin_id,
                    "account": name,
                    "region": "global",
                    "id": "demo-node-1",
                    "name": f"{name}-sample-node",
                    "kind": "vps",
                    "status": "RUNNING",
                    "cpu": 2,
                    "memory_gb": 4,
                    "disk_gb": 40,
                    "public_ip": "198.51.100.42",
                    "os_name": "Debian 12"
                }
            ],
            "notes": ["Edit ~/.config/cloudguard/plugins/" + plugin_id + "/run.py to connect your live API."]
        })

    json.dump({
        "provider": plugin_id,
        "installed": True,
        "cli_version": "plugin-0.1.0",
        "accounts": accounts
    }, sys.stdout)

if __name__ == "__main__":
    main()

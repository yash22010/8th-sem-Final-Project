import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"

const config = defineConfig([
	...nextVitals,
	globalIgnores([
		".next/**",
		"node_modules/**",
		".venv/**",
		"ai-proctoring-service/.venv/**",
		"ai-proctoring-service/**/__pycache__/**",
	]),
])

export default config

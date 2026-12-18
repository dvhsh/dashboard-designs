{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
  "vcs": {
    "enabled": true,
    "clientKind": "git",
    "useIgnoreFile": true
  },
  "files": {
    "ignoreUnknown": true,
    "includes": [
      "**",
      "!**/.next",
      "!**/.open-next",
      "!**/.wrangler",
      "!**/out",
      "!**/coverage",
      "!**/*.md",
      "!**/next-env.d.ts",
      "!cloudflare-env.d.ts",
      "!public",
      "!bench/results",
      "!tests/fixtures"
    ]
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "double",
      "trailingCommas": "all",
      "semicolons": "always"
    }
  },
  "css": {
    "parser": {
      "tailwindDirectives": true
    }
  },
  "linter": {
    "enabled": true,
    "domains": {
      "next": "recommended",
      "react": "recommended",
      "test": "recommended"
    },
    "rules": {
      "preset": "recommended",
      "nursery": {
        "useConsistentFunctionStyle": {
          "level": "error",
          "options": { "style": "expression" }
        },
        "useReactFunctionComponentDefinition": {
          "level": "error",
          "options": { "namedComponents": "arrowFunction" }
        },
        "useTailwindSortedClasses": {
          "level": "error",
          "fix": "safe"
        }
      },
      "suspicious": {
        "noConsole": "error",
        "noArrayIndexKey": "error"
      },
      "a11y": {
        "useSemanticElements": "error",
        "noLabelWithoutControl": {
          "level": "error",
          "options": { "inputComponents": ["Input", "Select", "Textarea"] }
        },
        "useKeyWithClickEvents": "error",
        "noStaticElementInteractions": "error"
      },
      "style": {
        "noNonNullAssertion": "error"
      }
    }
  },
  "assist": {
    "actions": {
      "source": {
        "organizeImports": "on"
      }
    }
  },
  "overrides": [
    {
      "includes": ["tests/**", "*.config.ts"],
      "linter": {
        "rules": {
          "style": { "noNonNullAssertion": "off" },
          "nursery": { "useConsistentFunctionStyle": "off" }
        }
      }
    }
  ]
}

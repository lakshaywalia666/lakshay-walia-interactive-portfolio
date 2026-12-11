# AstraCloud Developer Platform

**Status: architecture scaffold and source walkthrough.** This repository organizes an internal developer platform design around Kubernetes, GitOps, application templates, security, observability and recovery. It does not currently provide a complete deployed developer portal.

[Portfolio exercise](https://lakshaywalia.com/demos/browser/?project=astracloud-developer-platform) · [Portfolio](https://lakshaywalia.com/projects.html)

## What is included

- Architecture notes and staged implementation plans
- Directories for infrastructure, delivery, security and backup components
- A static walkthrough of the supplied source

The directory layout describes intended components. It is not evidence that cloud resources, clusters or integrations are operational.

## View the source walkthrough locally

```bash
docker build -f Dockerfile.demo -t astracloud-walkthrough .
docker run --rm -p 127.0.0.1:8080:80 astracloud-walkthrough
```

Open <http://127.0.0.1:8080>. This serves documentation only and does not provision infrastructure.

## Configuration

Use `.env.example` as a variable reference. Supply credentials through your own local environment or secret manager. Credential and account identifier values have been removed from the published history. No cloud accounts or secrets are required to view the walkthrough.

## Verified preview

The static walkthrough builds and serves successfully in Docker. The screenshot shows documentation, not a running developer platform.

![AstraCloud static source walkthrough](docs/screenshots/source-walkthrough.jpg)

# Azure setup (Container Apps)

One-time setup for the live site. Run these yourself with the Azure CLI (`az login` first).
Nothing here is Terraform, and nothing is stored in the repo.

Cost: the app runs on the Consumption plan with `--min-replicas 0`, so it scales to zero when
nobody is using it. A demo site like this normally stays inside the monthly free grant
(180,000 vCPU-seconds and 360,000 GiB-seconds per subscription). Check the
[pricing page](https://azure.microsoft.com/pricing/details/container-apps/) for your region.
The first request after it has been idle waits a few seconds while a container starts.

## 1. Variables

```bash
RG=rg-authflow-lab
LOCATION=southeastasia
ENV_NAME=cae-authflow-lab
APP=authflow-lab
IMAGE=ghcr.io/cdevmina/authflow-lab:latest
GH_REPO=CDevmina/authflow-lab
```

The image must be public on GHCR: GitHub, Packages, authflow-lab, Package settings, Change visibility.

## 2. Resource group, environment and app

```bash
az extension add --name containerapp --upgrade
az provider register --namespace Microsoft.App
az provider register --namespace Microsoft.OperationalInsights

az group create --name $RG --location $LOCATION
az containerapp env create --name $ENV_NAME --resource-group $RG --location $LOCATION

az containerapp create --name $APP --resource-group $RG --environment $ENV_NAME \
  --image $IMAGE --target-port 8080 --ingress external \
  --cpu 0.5 --memory 1.0Gi --min-replicas 0 --max-replicas 1 \
  --env-vars SPRING_PROFILES_ACTIVE=asgardeo ASGARDEO_ORG=<your-org> ADMIN_SCOPE=authflow:admin

az containerapp show --name $APP --resource-group $RG --query properties.configuration.ingress.fqdn -o tsv
```

`--max-replicas 1` matters: login sessions live in memory, so a second replica would not know you.

## 3. Asgardeo credentials as Container Apps secrets

Add `https://<fqdn>/login/oauth2/code/asgardeo` and `https://<fqdn>/` to the app's authorized
redirect URLs in Asgardeo first. Then:

```bash
az containerapp secret set --name $APP --resource-group $RG \
  --secrets asgardeo-client-id=<client-id> asgardeo-client-secret=<client-secret>
az containerapp update --name $APP --resource-group $RG \
  --set-env-vars ASGARDEO_CLIENT_ID=secretref:asgardeo-client-id \
                 ASGARDEO_CLIENT_SECRET=secretref:asgardeo-client-secret
```

## 4. Let GitHub Actions deploy without a stored password

GitHub gets a short-lived token from Azure through OpenID Connect federation. No client secret.

```bash
SUB=$(az account show --query id -o tsv)
TENANT=$(az account show --query tenantId -o tsv)
CLIENT_ID=$(az ad app create --display-name gh-authflow-lab-deploy --query appId -o tsv)
az ad sp create --id $CLIENT_ID

az ad app federated-credential create --id $CLIENT_ID --parameters "{
  \"name\": \"github-production\",
  \"issuer\": \"https://token.actions.githubusercontent.com\",
  \"subject\": \"repo:$GH_REPO:environment:production\",
  \"audiences\": [\"api://AzureADTokenExchange\"]
}"

# Contributor on this one resource group only.
az role assignment create --assignee $CLIENT_ID --role Contributor \
  --scope /subscriptions/$SUB/resourceGroups/$RG

echo "AZURE_CLIENT_ID=$CLIENT_ID  AZURE_TENANT_ID=$TENANT  AZURE_SUBSCRIPTION_ID=$SUB"
```

In the GitHub repo: Settings, Environments, create `production`. Then Settings, Secrets and
variables, Actions, Variables: add `AZURE_CLIENT_ID`, `AZURE_TENANT_ID` and `AZURE_SUBSCRIPTION_ID`.
These are identifiers, not secrets. The next push to `main` deploys.

## Tear down

```bash
az group delete --name $RG --yes --no-wait
az ad app delete --id $CLIENT_ID
```

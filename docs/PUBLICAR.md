# Publicar Anonimus Pizza automáticamente (GitHub → Firebase Hosting)

Con esto, cada vez que se fusiona algo a `main`, GitHub Actions compila y publica en https://anonimus-pizza.web.app, **sin llaves guardadas** (Workload Identity Federation). Se hace una sola vez.

Datos del proyecto: proyecto `anonimus-pizza`, repositorio `BreakGasper/Anonimus-Pizza-web`, workflow `.github/workflows/firebase-hosting.yml`.

## Parte 1 · Google Cloud Shell

Abre https://console.cloud.google.com con tu cuenta, elige el proyecto `anonimus-pizza` y abre **Cloud Shell** (icono `>_` arriba a la derecha). Pega **un bloque a la vez**.

**1. Tus datos**

```bash
PROJECT_ID=anonimus-pizza; REPO=BreakGasper/Anonimus-Pizza-web; PROJECT_NUM=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)'); gcloud config set project $PROJECT_ID
```

Si pide autorizar, acepta. Comprueba: `echo $PROJECT_NUM` debe mostrar un número.

**2. Activar servicios**

```bash
gcloud services enable iamcredentials.googleapis.com sts.googleapis.com iam.googleapis.com firebasehosting.googleapis.com
```

**3. Crear el pool** (si dice que ya existe, sigue)

```bash
gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"
```

**4. Crear el proveedor** (limitado a tu repositorio)

```bash
gcloud iam workload-identity-pools providers create-oidc github-provider --location=global --workload-identity-pool=github --issuer-uri="https://token.actions.githubusercontent.com" --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" --attribute-condition="assertion.repository=='$REPO'"
```

Si ya existe, usa en su lugar:

```bash
gcloud iam workload-identity-pools providers update-oidc github-provider --location=global --workload-identity-pool=github --attribute-condition="assertion.repository=='$REPO'"
```

**5. Crear la cuenta que publica**

```bash
gcloud iam service-accounts create github-deployer --display-name="GitHub deployer"
```

**6. Darle sus roles** (mínimos para publicar Hosting y las reglas de Firestore)

```bash
for R in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer roles/firebaserules.admin roles/datastore.viewer; do gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:github-deployer@$PROJECT_ID.iam.gserviceaccount.com" --role="$R"; done
```

**7. Permitir que tu repositorio use esa cuenta e imprimir los valores**

```bash
gcloud iam service-accounts add-iam-policy-binding github-deployer@$PROJECT_ID.iam.gserviceaccount.com --role="roles/iam.workloadIdentityUser" --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUM/locations/global/workloadIdentityPools/github/attribute.repository/$REPO"; echo "GCP_WIF_PROVIDER=projects/$PROJECT_NUM/locations/global/workloadIdentityPools/github/providers/github-provider"; echo "GCP_SERVICE_ACCOUNT=github-deployer@$PROJECT_ID.iam.gserviceaccount.com"
```

Las dos últimas líneas son tus valores para la Parte 2.

## Parte 2 · Variables en GitHub

1. Abre https://github.com/BreakGasper/Anonimus-Pizza-web/settings/variables/actions
2. Pestaña **Variables** → **New repository variable** (no *Secrets*).
3. Crea `GCP_WIF_PROVIDER` con el primer valor completo.
4. Crea `GCP_SERVICE_ACCOUNT` con el segundo.

## Parte 3 · Probar

En GitHub: **Actions → Deploy a Firebase Hosting → Run workflow**. Debe terminar en verde y el sitio se actualiza.

## Uso diario

Rama de trabajo → Pull Request → *squash merge* a `main` → el workflow publica solo. Comprueba que la acción termine en verde.

## Problemas comunes

- **"Failed to authenticate"**: revisa que las dos variables estén bien escritas y que el paso 7 se haya ejecutado; vuelve a lanzar el workflow.
- **Permiso denegado al publicar reglas**: falta el rol `roles/firebaserules.admin` (paso 6).
- **Esta cuenta no puede borrar datos de Firestore** a propósito (solo lectura, `datastore.viewer`). Si alguna vez le das `roles/datastore.user` para una tarea puntual, quítalo después:

```bash
gcloud projects remove-iam-policy-binding anonimus-pizza --member="serviceAccount:github-deployer@anonimus-pizza.iam.gserviceaccount.com" --role="roles/datastore.user"
```

Nunca guardes llaves JSON ni secretos en el repositorio. La configuración web de Firebase sí es pública.

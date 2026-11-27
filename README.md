# MEDNEX HOSPITAL
Next.js + TypeScript + Tailwind + Framer Motion. Static site, deployed to GitHub Pages by `.github/workflows/deploy.yml`.

## Local
    npm install
    npm run dev          # http://localhost:3000

## Publish on GitHub
    git init
    git add .
    git commit -m "MEDNEX HOSPITAL"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/mednex-hospital.git
    git push -u origin main
Then on GitHub: Settings -> Pages -> Source: **GitHub Actions**. Site: https://YOUR_USERNAME.github.io/mednex-hospital/

Demo only: data lives in the visitor's browser (localStorage). Do not enter real patient data.

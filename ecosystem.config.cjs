module.exports = {
  apps: [
    {
      name: 'skyclick-agency-os',
      cwd: __dirname,
      script: 'npm',
      args: 'start',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
}

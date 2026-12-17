export default {
    paths: ['e2e/features/**/*.feature'],
    import: ['e2e/support/**/*.ts', 'e2e/steps/**/*.ts'],
    format: ['progress-bar', 'html:e2e-reports/report.html'],
    formatOptions: { snippetInterface: 'async-await' },
}

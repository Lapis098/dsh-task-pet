window.__ModuleLoader__.load({
  id: 'dsh-task-pet',
  // The pet lives in a native macOS window owned by the Host half. The Client
  // half intentionally renders nothing inside DSH; it remains so the plugin
  // entry can hot-reload away any older in-page decoration.
  factory() {
    return {
      apply() {},
    }
  },
})

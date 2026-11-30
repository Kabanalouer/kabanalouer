"use client";

import { Component, type ReactNode } from "react";

// Filet de sécurité autour de la carte : si Google Maps plante (ex. erreur « baseVal »
// dans la création des marqueurs), la liste des chalets reste affichée et seule la
// carte est remplacée par un bloc discret. L'erreur reste signalée à Admin → Erreurs
// par le suivi d'erreurs du navigateur (ErrorReporter).
export default class MapErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    // Journal navigateur seulement : le rapport serveur passe par ErrorReporter (window.onerror).
    console.warn("[map] erreur de carte masquée", error);
  }

  render() {
    if (this.state.failed) {
      return <div className="w-full h-full min-h-[120px] bg-charcoal-50" aria-hidden="true" />;
    }
    return this.props.children;
  }
}

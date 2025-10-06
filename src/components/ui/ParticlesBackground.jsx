import React, { useCallback } from "react";
import Particles from "react-tsparticles";
import { loadSlim } from "tsparticles-slim";
import { useTheme } from "../../context/ThemeContext";

const ParticlesBackground = () => {
  const { theme } = useTheme();

  const particlesInit = useCallback(async (engine) => {
    await loadSlim(engine);
  }, []);

  // Dynamic colors based on theme
  const particleColors = theme === 'dark'
    ? ["#818cf8", "#a78bfa", "#f472b6", "#60a5fa"]
    : ["#6366f1", "#8b5cf6", "#ec4899", "#3b82f6"];

  const linkColor = theme === 'dark' ? "#a78bfa" : "#8b5cf6";

  const particlesConfig = {
    background: {
      color: {
        value: "transparent",
      },
    },
    fpsLimit: 120,
    interactivity: {
      events: {
        onClick: {
          enable: true,
          mode: "push",
        },
        onHover: {
          enable: true,
          mode: "repulse",
        },
        resize: true,
      },
      modes: {
        push: {
          quantity: 4,
        },
        repulse: {
          distance: 150,
          duration: 0.4,
        },
      },
    },
    particles: {
      color: {
        value: particleColors,
      },
      links: {
        color: linkColor,
        distance: 150,
        enable: true,
        opacity: theme === 'dark' ? 0.4 : 0.3,
        width: 1,
      },
      move: {
        direction: "none",
        enable: true,
        outModes: {
          default: "bounce",
        },
        random: false,
        speed: 2,
        straight: false,
      },
      number: {
        density: {
          enable: true,
          area: 800,
        },
        value: 80,
      },
      opacity: {
        value: 0.5,
        random: true,
        anim: {
          enable: true,
          speed: 1,
          opacity_min: 0.1,
          sync: false,
        },
      },
      shape: {
        type: ["circle", "triangle", "polygon"],
        polygon: {
          nb_sides: 6,
        },
      },
      size: {
        value: { min: 1, max: 5 },
        random: true,
        anim: {
          enable: true,
          speed: 3,
          size_min: 0.1,
          sync: false,
        },
      },
    },
    detectRetina: true,
  };

  return (
    <Particles
      id="tsparticles"
      init={particlesInit}
      options={particlesConfig}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: -1,
      }}
    />
  );
};

export default ParticlesBackground;

'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';

import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center cursor-pointer justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-brand-orange text-white hover:opacity-90',
        destructive: 'bg-rose-600 text-white hover:bg-rose-500',
        cool: 'bg-gradient-to-t border border-b-2 border-zinc-950/40 from-brand-orange to-orange-400 shadow-md ring-1 ring-inset ring-white/25 transition-[filter] duration-200 hover:brightness-110 active:brightness-90 text-white',
        outline: 'border border-brand-border bg-transparent hover:bg-white/10 text-[var(--cb-text)]',
        secondary: 'bg-white/10 text-[var(--cb-text)] hover:opacity-85',
        ghost: 'hover:bg-white/10 text-[var(--cb-text)]',
        link: 'text-brand-orange underline-offset-4 hover:underline'
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-md px-8',
        icon: 'h-9 w-9'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props}
    />
  );
});
Button.displayName = 'Button';

const liquidbuttonVariants = cva(
  'inline-flex items-center justify-center cursor-pointer gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-300 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*="size-"])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50',
  {
    variants: {
      variant: {
        default: 'bg-transparent hover:scale-[1.03] active:scale-[0.98] text-[var(--cb-text)]',
        accent: 'bg-brand-orange/90 hover:bg-brand-orange hover:scale-[1.02] active:scale-[0.98] text-white',
        destructive: 'bg-rose-600/90 text-white hover:bg-rose-600',
        outline: 'border border-brand-border bg-transparent hover:bg-white/10 text-[var(--cb-text)]',
        secondary: 'bg-white/10 text-[var(--cb-text)] hover:opacity-85',
        ghost: 'hover:bg-white/10 text-[var(--cb-text)]',
        link: 'text-brand-orange underline-offset-4 hover:underline'
      },
      size: {
        default: 'h-9 px-4 py-2 text-xs',
        sm: 'h-8 text-xs gap-1.5 px-3.5',
        lg: 'h-10 px-6 text-xs',
        xl: 'h-12 px-8 text-sm',
        xxl: 'h-14 px-10 text-sm',
        icon: 'size-9'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'lg'
    }
  }
);

function GlassFilter({ id }) {
  return (
    <svg className="hidden" aria-hidden="true">
      <defs>
        <filter
          id={id}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.05 0.05"
            numOctaves="1"
            seed="1"
            result="turbulence"
          />
          <feGaussianBlur in="turbulence" stdDeviation="2" result="blurredNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="blurredNoise"
            scale="70"
            xChannelSelector="R"
            yChannelSelector="B"
            result="displaced"
          />
          <feGaussianBlur in="displaced" stdDeviation="4" result="finalBlur" />
          <feComposite in="finalBlur" in2="finalBlur" operator="over" />
        </filter>
      </defs>
    </svg>
  );
}

const LiquidButton = React.forwardRef(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    const rawId = React.useId();
    const filterId = `container-glass-${rawId.replace(/:/g, '')}`;

    return (
      <Comp
        ref={ref}
        data-slot="button"
        className={cn('relative isolate overflow-hidden', liquidbuttonVariants({ variant, size, className }))}
        {...props}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 rounded-full transition-all shadow-[0_0_6px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3px_rgba(0,0,0,0.65),inset_-3px_-3px_0.5px_-3px_rgba(0,0,0,0.55),inset_1px_1px_1px_-0.5px_rgba(0,0,0,0.35),inset_-1px_-1px_1px_-0.5px_rgba(0,0,0,0.35),inset_0_0_6px_4px_rgba(255,255,255,0.16),0_0_12px_rgba(255,255,255,0.1)] dark:shadow-[0_0_8px_rgba(0,0,0,0.12),0_2px_8px_rgba(0,0,0,0.28),inset_3px_3px_0.5px_-3.5px_rgba(255,255,255,0.18),inset_-3px_-3px_0.5px_-3.5px_rgba(255,255,255,0.65),inset_1px_1px_1px_-0.5px_rgba(255,255,255,0.45),inset_-1px_-1px_1px_-0.5px_rgba(255,255,255,0.45),inset_0_0_6px_5px_rgba(255,255,255,0.08),inset_0_0_2px_2px_rgba(255,255,255,0.05),0_0_12px_rgba(0,0,0,0.18)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 isolate -z-10 overflow-hidden rounded-full"
          style={{ backdropFilter: `blur(10px) url("#${filterId}")` }}
        />
        <span className="pointer-events-none relative z-10 inline-flex items-center justify-center gap-2">
          {children}
        </span>
        <GlassFilter id={filterId} />
      </Comp>
    );
  }
);
LiquidButton.displayName = 'LiquidButton';

/** Specular Liquid Glass input shell matching LiquidButton's layered rim & shadow */
const LiquidGlassInput = React.forwardRef(
  ({ icon: Icon, rightSlot, className, wrapperClassName, ...props }, ref) => {
    const rawId = React.useId();
    const filterId = `container-glass-in-${rawId.replace(/:/g, '')}`;

    return (
      <div
        className={cn(
          'liquid-glass-field group relative isolate flex items-center w-full rounded-full overflow-hidden transition-all duration-300',
          wrapperClassName
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 rounded-full transition-all shadow-[0_0_6px_rgba(0,0,0,0.04),0_2px_8px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3px_rgba(0,0,0,0.55),inset_-3px_-3px_0.5px_-3px_rgba(0,0,0,0.45),inset_1px_1px_1px_-0.5px_rgba(0,0,0,0.28),inset_-1px_-1px_1px_-0.5px_rgba(0,0,0,0.28),inset_0_0_6px_4px_rgba(255,255,255,0.22),0_0_12px_rgba(255,255,255,0.12)] dark:shadow-[0_0_8px_rgba(0,0,0,0.18),0_4px_14px_rgba(0,0,0,0.32),inset_3px_3px_0.5px_-3.5px_rgba(255,255,255,0.2),inset_-3px_-3px_0.5px_-3.5px_rgba(255,255,255,0.6),inset_1px_1px_1px_-0.5px_rgba(255,255,255,0.42),inset_-1px_-1px_1px_-0.5px_rgba(255,255,255,0.38),inset_0_0_6px_5px_rgba(255,255,255,0.07),inset_0_0_2px_2px_rgba(255,255,255,0.04)] group-focus-within:ring-2 group-focus-within:ring-brand-orange/50"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 rounded-full"
          style={{
            background: 'var(--cb-glass)',
            backdropFilter: `blur(14px) url("#${filterId}")`
          }}
        />
        {Icon && (
          <Icon className="relative z-10 w-4 h-4 ml-4 text-[var(--cb-muted)] group-focus-within:text-[var(--cb-accent)] shrink-0 transition-colors pointer-events-none" />
        )}
        <input
          ref={ref}
          className={cn(
            'liquid-glass-native relative z-10 w-full bg-transparent border-0 outline-none focus:outline-none focus:ring-0 py-3.5 text-sm text-[var(--cb-text)] placeholder:text-[var(--cb-faint)] disabled:opacity-60 disabled:cursor-not-allowed',
            Icon ? 'pl-2.5' : 'pl-5',
            rightSlot ? 'pr-2' : 'pr-5',
            className
          )}
          {...props}
        />
        {rightSlot && <div className="relative z-10 pr-3 shrink-0">{rightSlot}</div>}
        <GlassFilter id={filterId} />
      </div>
    );
  }
);
LiquidGlassInput.displayName = 'LiquidGlassInput';

const colorVariants = {
  default: {
    outer: 'bg-gradient-to-b from-[#000] to-[#A0A0A0]',
    inner: 'bg-gradient-to-b from-[#FAFAFA] via-[#3E3E3E] to-[#E5E5E5]',
    button: 'bg-gradient-to-b from-[#B9B9B9] to-[#969696]',
    textColor: 'text-white',
    textShadow: '[text-shadow:_0_-1px_0_rgb(80_80_80_/_100%)]'
  },
  primary: {
    outer: 'bg-gradient-to-b from-[#000] to-[#A0A0A0]',
    inner: 'bg-gradient-to-b from-orange-300 via-orange-600 to-orange-900',
    button: 'bg-gradient-to-b from-[var(--cb-accent)] to-orange-700',
    textColor: 'text-white',
    textShadow: '[text-shadow:_0_-1px_0_rgb(120_40_10_/_100%)]'
  },
  success: {
    outer: 'bg-gradient-to-b from-[#005A43] to-[#7CCB9B]',
    inner: 'bg-gradient-to-b from-[#E5F8F0] via-[#00352F] to-[#D1F0E6]',
    button: 'bg-gradient-to-b from-[#9ADBC8] to-[#3E8F7C]',
    textColor: 'text-[#FFF7F0]',
    textShadow: '[text-shadow:_0_-1px_0_rgb(6_78_59_/_100%)]'
  },
  error: {
    outer: 'bg-gradient-to-b from-[#5A0000] to-[#FFAEB0]',
    inner: 'bg-gradient-to-b from-[#FFDEDE] via-[#680002] to-[#FFE9E9]',
    button: 'bg-gradient-to-b from-[#F08D8F] to-[#A45253]',
    textColor: 'text-[#FFF7F0]',
    textShadow: '[text-shadow:_0_-1px_0_rgb(146_64_14_/_100%)]'
  },
  gold: {
    outer: 'bg-gradient-to-b from-[#917100] to-[#EAD98F]',
    inner: 'bg-gradient-to-b from-[#FFFDDD] via-[#856807] to-[#FFF1B3]',
    button: 'bg-gradient-to-b from-[#FFEBA1] to-[#9B873F]',
    textColor: 'text-[#FFFDE5]',
    textShadow: '[text-shadow:_0_-1px_0_rgb(178_140_2_/_100%)]'
  },
  bronze: {
    outer: 'bg-gradient-to-b from-[#864813] to-[#E9B486]',
    inner: 'bg-gradient-to-b from-[#EDC5A1] via-[#5F2D01] to-[#FFDEC1]',
    button: 'bg-gradient-to-b from-[#FFE3C9] to-[#A36F3D]',
    textColor: 'text-[#FFF7F0]',
    textShadow: '[text-shadow:_0_-1px_0_rgb(124_45_18_/_100%)]'
  }
};

const metalButtonVariants = (variant = 'default', isPressed, isHovered, isTouchDevice) => {
  const colors = colorVariants[variant] || colorVariants.default;
  const transitionStyle = 'all 250ms cubic-bezier(0.1, 0.4, 0.2, 1)';

  return {
    wrapper: cn('relative inline-flex transform-gpu rounded-md p-[1.25px] will-change-transform', colors.outer),
    wrapperStyle: {
      transform: isPressed ? 'translateY(2.5px) scale(0.99)' : 'translateY(0) scale(1)',
      boxShadow: isPressed
        ? '0 1px 2px rgba(0, 0, 0, 0.15)'
        : isHovered && !isTouchDevice
        ? '0 4px 12px rgba(0, 0, 0, 0.12)'
        : '0 3px 8px rgba(0, 0, 0, 0.08)',
      transition: transitionStyle,
      transformOrigin: 'center center'
    },
    inner: cn('absolute inset-[1px] transform-gpu rounded-lg will-change-transform', colors.inner),
    innerStyle: {
      transition: transitionStyle,
      transformOrigin: 'center center',
      filter: isHovered && !isPressed && !isTouchDevice ? 'brightness(1.05)' : 'none'
    },
    button: cn(
      'relative z-10 m-[1px] inline-flex h-11 transform-gpu cursor-pointer items-center justify-center overflow-hidden rounded-md px-6 py-2 text-sm leading-none font-semibold will-change-transform outline-none',
      colors.button,
      colors.textColor,
      colors.textShadow
    ),
    buttonStyle: {
      transform: isPressed ? 'scale(0.97)' : 'scale(1)',
      transition: transitionStyle,
      transformOrigin: 'center center',
      filter: isHovered && !isPressed && !isTouchDevice ? 'brightness(1.02)' : 'none'
    }
  };
};

const ShineEffect = ({ isPressed }) => (
  <div
    className={cn(
      'pointer-events-none absolute inset-0 z-20 overflow-hidden transition-opacity duration-300',
      isPressed ? 'opacity-20' : 'opacity-0'
    )}
  >
    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-transparent via-neutral-100 to-transparent" />
  </div>
);

export const MetalButton = React.forwardRef(
  ({ children, className, variant = 'default', ...props }, ref) => {
    const [isPressed, setIsPressed] = React.useState(false);
    const [isHovered, setIsHovered] = React.useState(false);
    const [isTouchDevice, setIsTouchDevice] = React.useState(false);

    React.useEffect(() => {
      setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    }, []);

    const variants = metalButtonVariants(variant, isPressed, isHovered, isTouchDevice);

    return (
      <div className={variants.wrapper} style={variants.wrapperStyle}>
        <div className={variants.inner} style={variants.innerStyle} />
        <button
          ref={ref}
          className={cn(variants.button, className)}
          style={variants.buttonStyle}
          {...props}
          onMouseDown={() => setIsPressed(true)}
          onMouseUp={() => setIsPressed(false)}
          onMouseLeave={() => {
            setIsPressed(false);
            setIsHovered(false);
          }}
          onMouseEnter={() => {
            if (!isTouchDevice) setIsHovered(true);
          }}
          onTouchStart={() => setIsPressed(true)}
          onTouchEnd={() => setIsPressed(false)}
          onTouchCancel={() => setIsPressed(false)}
        >
          <ShineEffect isPressed={isPressed} />
          {children || 'Button'}
          {isHovered && !isPressed && !isTouchDevice && (
            <div className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-t from-transparent to-white/5" />
          )}
        </button>
      </div>
    );
  }
);
MetalButton.displayName = 'MetalButton';

export { Button, buttonVariants, liquidbuttonVariants, LiquidButton, LiquidGlassInput };

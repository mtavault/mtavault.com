const variant = 'soft';

// Everything that floats above the page. Same color as the cards, but opaque:
// Firefox changes translucent colors above a playing video.
const panel = 'glass bg-(--surface-solid) ring-accented shadow-xl shadow-black/50';
const menu = `${panel} rounded-lg`;
const overlay = 'bg-default/75';

// Rows look like the ones in the filter sidebar
const listItem = 'data-highlighted:not-data-disabled:before:bg-elevated data-[state=checked]:text-highlighted data-[state=checked]:before:bg-primary/20';
const listCheck = 'size-3! text-primary';
const listScroll = '[scrollbar-width:thin] [scrollbar-color:var(--ui-border-accented)_transparent]';

export default defineAppConfig({
  ui: {
    colors: {
      primary: 'brand',
      secondary: 'blue',
      success: 'green',
      info: 'blue',
      warning: 'yellow',
      error: 'red',
      neutral: 'ink',
    },
    icons: {
      arrowDown: 'fas:arrow-down',
      arrowLeft: 'fas:arrow-left',
      arrowRight: 'fas:arrow-right',
      arrowUp: 'fas:arrow-up',
      check: 'fas:check',
      chevronDoubleLeft: 'fas:chevrons-left',
      chevronDoubleRight: 'fas:chevrons-right',
      chevronDown: 'fas:chevron-down',
      chevronUp: 'fas:chevron-up',
      chevronLeft: 'fas:chevron-left',
      chevronRight: 'fas:chevron-right',
      close: 'fas:xmark',
    },
    header: {
      slots: {
        root: 'backdrop-blur-md z-500',
      },
    },

    container: {
      base: 'py-4',
    },

    button: {
      defaultVariants: {
        variant,
      },
      variants: {
        size: {
          xxl: {
            base: 'px-5 py-2.5 text-lg gap-2.5 rounded-lg',
            leadingIcon: 'size-6',
            trailingIcon: 'size-6',
          },
        },
      },
      compoundVariants: [
        {
          color: 'primary',
          variant: 'solid',
          class: 'text-white hover:bg-primary-600 active:bg-primary-600',
        },
      ],
    },
    // White reads better than the default dark icons on the brand color
    checkbox: {
      slots: {
        indicator: 'text-white',
      },
    },
    stepper: {
      slots: {
        trigger: 'group-data-[state=active]:text-white group-data-[state=completed]:text-white',
      },
    },
    card: {
      defaultVariants: {
        variant: 'solid',
      },
    },
    pageCard: {
      slots: {
        wrapper: 'flex-row items-center gap-2 flex-wrap',
        leading: 'flex items-center mb-0',
        title: 'text-base font-semibold',
        footer: 'basis-full',
      },
      defaultVariants: {
        variant: 'solid',
      },
      variants: {
        variant: {
          soft: {
            root: 'shadow-md shadow-(color:--ui-bg-muted)',
          },
          solid: {
            root: 'bg-elevated ring ring-default text-inherit',
            title: 'text-inherit',
          },
        },
      },
      compoundVariants: [
        {
          variant: 'solid',
          to: true,
          class: {
            root: 'hover:bg-accented',
          },
        },
      ],
    },
    dropdownMenu: {
      slots: {
        content: menu,
      },
      variants: {
        active: {
          false: {
            item: 'data-highlighted:before:bg-elevated',
          },
        },
      },
    },
    contextMenu: {
      slots: {
        content: menu,
      },
      variants: {
        active: {
          false: {
            item: 'data-highlighted:before:bg-elevated',
          },
        },
      },
    },
    popover: {
      slots: {
        content: menu,
      },
    },
    tooltip: {
      slots: {
        content: `${panel} rounded-md`,
      },
    },
    toast: {
      slots: {
        root: panel,
      },
    },
    modal: {
      slots: {
        content: panel,
        // Needs the !, the global h2 size would win otherwise
        title: 'text-lg!',
      },
      variants: {
        overlay: {
          true: {
            overlay,
          },
        },
      },
    },
    slideover: {
      slots: {
        overlay,
        content: panel,
        title: 'text-lg!',
      },
    },
    // Same surface as the cards
    empty: {
      slots: {
        root: 'py-12 sm:py-16 lg:py-20',
        avatar: 'bg-accented',
        // Needs the !, the global h2 size would win otherwise
        title: 'text-lg! font-semibold',
      },
      variants: {
        variant: {
          outline: {
            root: 'bg-elevated ring-inset',
          },
        },
      },
      defaultVariants: {
        size: 'xl',
      },
    },
    input: {
      defaultVariants: {
        variant,
      },
    },
    select: {
      slots: {
        content: `${menu} min-w-fit`,
        item: listItem,
        itemTrailing: 'self-center',
        itemTrailingIcon: listCheck,
        viewport: listScroll,
      },
      defaultVariants: {
        variant,
      },
    },
    textarea: {
      defaultVariants: {
        variant,
      },
    },
    selectMenu: {
      slots: {
        content: `${menu} min-w-fit`,
        item: listItem,
        itemTrailing: 'self-center',
        itemTrailingIcon: listCheck,
        viewport: listScroll,
      },
      defaultVariants: {
        variant,
      },
    },
    inputMenu: {
      slots: {
        content: menu,
        item: listItem,
        itemTrailing: 'self-center',
        itemTrailingIcon: listCheck,
        viewport: listScroll,
      },
      defaultVariants: {
        variant,
      },
    },
    inputNumber: {
      defaultVariants: {
        variant,
      },
    },
    inputTags: {
      defaultVariants: {
        variant,
      },
    },
    inputDate: {
      defaultVariants: {
        variant,
      },
    },
    inputTime: {
      defaultVariants: {
        variant,
      },
    },
    pinInput: {
      defaultVariants: {
        variant,
      },
    },
    pageHero: {
      slots: {
        container: 'py-16! gap-4!',
      },
    },
    footer: {
      slots: {
        root: 'mt-8 border-t border-default',
        container: 'py-4!',
        right: 'flex-wrap justify-center',
      },
    },
  },
});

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
    // All of them, the default ones are from a set that isn't installed
    icons: {
      arrowDown: 'fas:arrow-down',
      arrowLeft: 'fas:arrow-left',
      arrowRight: 'fas:arrow-right',
      arrowUp: 'fas:arrow-up',
      caution: 'fas:circle-exclamation',
      check: 'fas:check',
      chevronDoubleLeft: 'fas:chevrons-left',
      chevronDoubleRight: 'fas:chevrons-right',
      chevronDown: 'fas:chevron-down',
      chevronLeft: 'fas:chevron-left',
      chevronRight: 'fas:chevron-right',
      chevronUp: 'fas:chevron-up',
      close: 'fas:xmark',
      copy: 'fas:copy',
      copyCheck: 'fas:check',
      dark: 'fas:moon',
      drag: 'fas:grip-vertical',
      edit: 'fas:pen',
      ellipsis: 'fas:ellipsis',
      error: 'fas:circle-xmark',
      external: 'fas:arrow-up-right',
      eye: 'fas:eye',
      eyeOff: 'fas:eye-slash',
      file: 'fas:file',
      folder: 'fas:folder',
      folderOpen: 'fas:folder-open',
      hash: 'fas:hashtag',
      info: 'fas:circle-info',
      light: 'fas:sun',
      loading: 'fas:spinner-third',
      menu: 'fas:bars',
      minus: 'fas:minus',
      panelClose: 'fas:sidebar',
      panelOpen: 'fas:sidebar',
      plus: 'fas:plus',
      reload: 'fas:arrow-rotate-left',
      search: 'fas:magnifying-glass',
      star: 'fas:star',
      stop: 'fas:stop',
      success: 'fas:circle-check',
      system: 'fas:desktop',
      tip: 'fas:lightbulb',
      trash: 'fas:trash',
      upload: 'fas:upload',
      warning: 'fas:triangle-exclamation',
    },
    header: {
      slots: {
        // Always where the panel floats, so nothing moves when it appears. Only the part that can be seen blocks the page below.
        root: 'top-[8px] z-500 pointer-events-none border-transparent bg-transparent backdrop-blur-none',
        // The panel is behind the links and starts outside of them, so they stay in line with the page
        container:
          "relative *:pointer-events-auto before:pointer-events-auto before:absolute before:inset-x-2 before:inset-y-1 before:-z-1 before:rounded-lg before:bg-(--surface-solid) before:shadow-xl before:ring before:shadow-black/50 before:ring-accented before:transition-opacity before:content-[''] sm:before:inset-x-3 lg:before:inset-x-4",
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
        // Dialogs and slideovers are at 501
        content: `${menu} z-502 min-w-fit`,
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
        // Dialogs and slideovers are at 501
        content: `${menu} z-502 min-w-fit`,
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
  },
});

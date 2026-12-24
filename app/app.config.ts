const variant = 'soft';

export default defineAppConfig({
  ui: {
    colors: {
      primary: 'periwinkle',
      secondary: 'blue',
      success: 'green',
      info: 'blue',
      warning: 'yellow',
      error: 'red',
      neutral: 'mist',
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
    },
    card: {
      defaultVariants: {
        variant: 'solid',
      },
    },
    pageCard: {
      slots: {
        // wrapper: 'flex-row gap-4 items-center',
        leading: 'mb-0',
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
            root: 'bg-elevated text-inherit ',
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
    input: {
      defaultVariants: {
        variant,
      },
    },
    select: {
      slots: {
        content: 'min-w-fit',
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
      defaultVariants: {
        variant,
      },
    },
    inputMenu: {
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
        root: 'bg-default/75 backdrop-blur-md fixed bottom-0 z-500 w-full border-t border-default',
        container: 'py-1!',
      },
    },
  },
});

import React from 'react';
import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { ChevronDown } from 'lucide-react';
import { MotionAccordion } from '../motion';

export interface AccordionItemData {
  value: string;
  title: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface AccordionProps {
  items: AccordionItemData[];
  defaultValue?: string[];
  multiple?: boolean;
  className?: string;
}

export function Accordion({
  items,
  defaultValue,
  multiple = true,
  className = '',
}: AccordionProps) {
  return (
    <BaseAccordion.Root
      defaultValue={defaultValue}
      multiple={multiple}
      className={className}
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}
    >
      {items.map((item) => (
        <BaseAccordion.Item
          key={item.value}
          value={item.value}
          disabled={item.disabled}
          style={{
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-surface)',
            overflow: 'hidden',
          }}
        >
          <BaseAccordion.Header style={{ margin: 0 }}>
            <BaseAccordion.Trigger
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-2)',
                padding: 'var(--space-3) var(--space-4)',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: 'inherit',
                fontWeight: 600,
                fontSize: 'var(--type-callout-size)',
                color: 'var(--text-primary)',
              }}
            >
              <span>{item.title}</span>
              <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel
            style={{
              padding: '0 var(--space-4) var(--space-4)',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <MotionAccordion>
              <div style={{ paddingTop: 'var(--space-3)' }}>{item.content}</div>
            </MotionAccordion>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}

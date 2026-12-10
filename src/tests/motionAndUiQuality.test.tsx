import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  MotionButton,
  MotionCard,
  MotionDrawerContent,
  MotionModalContent,
  MotionPage,
  MotionPopoverContent,
  MotionProvider,
  MotionTooltipContent,
  motionPresets,
} from '../components/motion';
import { Button, DestructiveButton, DestructiveOutlineButton } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { resolveModuleStatus } from '../config/statusRegistry';
import { SEMANTIC_STATUS_COLORS } from '../constants/statusColors';
import { MOTION_EASE, motionTransitions } from '../lib/motion';

describe('Ticketwale Unified Motion System & UI Quality Standards', () => {
  it('renders Motion primitives inside MotionProvider and keeps lib/motion unified with components/motion', () => {
    expect(MOTION_EASE).toBeDefined();
    expect(motionTransitions.standard).toBeDefined();
    expect(motionPresets.modal).toBeDefined();

    render(
      <MotionProvider>
        <MotionPage routeKey="/dashboard">
          <MotionCard interactive>
            <span>KPI Card</span>
          </MotionCard>
          <MotionButton>Submit Action</MotionButton>
          <MotionModalContent>
            <div>Modal Body</div>
          </MotionModalContent>
          <MotionDrawerContent>
            <div>Drawer Body</div>
          </MotionDrawerContent>
          <MotionPopoverContent variant="dropdown">
            <div>Dropdown Content</div>
          </MotionPopoverContent>
          <MotionTooltipContent>
            <div>Tooltip Text</div>
          </MotionTooltipContent>
        </MotionPage>
      </MotionProvider>
    );

    expect(screen.getByText('KPI Card')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit Action' })).toBeInTheDocument();
    expect(screen.getByText('Modal Body')).toBeInTheDocument();
    expect(screen.getByText('Drawer Body')).toBeInTheDocument();
    expect(screen.getByText('Dropdown Content')).toBeInTheDocument();
    expect(screen.getByText('Tooltip Text')).toBeInTheDocument();
  });

  it('enforces distinct destructive CTA styling (solid red confirm vs destructive-outline secondary triggers)', () => {
    render(
      <div>
        <DestructiveButton>Confirm Delete</DestructiveButton>
        <DestructiveOutlineButton>Delete Event</DestructiveOutlineButton>
        <Button variant="destructive-outline">Revert Allocation</Button>
      </div>
    );

    expect(screen.getByRole('button', { name: 'Confirm Delete' })).toHaveClass('tw-btn-destructive');
    expect(screen.getByRole('button', { name: 'Delete Event' })).toHaveClass('tw-btn-destructive-outline');
    expect(screen.getByRole('button', { name: 'Revert Allocation' })).toHaveClass('tw-btn-destructive-outline');
  });

  it('renders distinct StatusBadge pills across Upcoming blue, Ongoing teal, Published green, Warning orange, Pending amber, Neutral grey, and Cancelled red', () => {
    const ongoing = resolveModuleStatus('event', 'Ongoing');
    const upcoming = resolveModuleStatus('event', 'Upcoming');
    const published = resolveModuleStatus('event', 'Published');
    const paused = resolveModuleStatus('event', 'Paused');
    const pending = resolveModuleStatus('event', 'Pending');
    const completed = resolveModuleStatus('event', 'Completed');
    const cancelled = resolveModuleStatus('event', 'Cancelled');

    render(
      <div>
        <StatusBadge {...ongoing} />
        <StatusBadge {...upcoming} />
        <StatusBadge {...published} />
        <StatusBadge {...paused} />
        <StatusBadge {...pending} />
        <StatusBadge {...completed} />
        <StatusBadge {...cancelled} />
      </div>
    );

    expect(document.querySelector('.tw-pill-teal')).toHaveTextContent('Ongoing');
    expect(document.querySelector('.tw-pill-info')).toHaveTextContent('Upcoming');
    expect(document.querySelector('.tw-pill-success')).toHaveTextContent('Published');
    expect(document.querySelector('.tw-pill-orange')).toHaveTextContent('Paused');
    expect(document.querySelector('.tw-pill-warning')).toHaveTextContent('Pending');
    expect(document.querySelector('.tw-pill-neutral')).toHaveTextContent('Completed');
    expect(document.querySelector('.tw-pill-danger')).toHaveTextContent('Cancelled');
    expect(Object.keys(SEMANTIC_STATUS_COLORS)).toHaveLength(7);
  });
});

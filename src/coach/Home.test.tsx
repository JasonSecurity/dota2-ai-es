// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../v2/i18n/I18nProvider', () => ({ useI18n: () => ({ lang: 'en', setLang: () => {} }) }));
const scoreboard = vi.fn();
const recent = vi.fn(async (_id: string) => ({ account_id: 0, empty_hint: null, matches: [] as unknown[] }));
vi.mock('./api', async (orig) => ({ ...(await orig<typeof import('./api')>()), fetchScoreboard: (...a: unknown[]) => scoreboard(...a), fetchRecentMatches: (id: string) => recent(id) }));
const { CoachHome } = await import('./CoachApp');

afterEach(() => { cleanup(); scoreboard.mockReset(); recent.mockClear(); window.localStorage.clear(); });
const home = () => render(<MemoryRouter><CoachHome /></MemoryRouter>);

describe('home: coming back after the next game', () => {
  const legacyGoal = (accountId: number | null) => ({
    id: 'g1', goal: { kind: 'deaths_per10_max', max: 2, label: { en: 'At most 2 deaths per 10 minutes', zh: 'x' } },
    action: { en: 'a', zh: 'a' }, findingId: 'agent:1', fromMatch: 9091400302, fromStart: 1, accountId, heroId: 29, setAt: 1,
  });

  it('a saved friend code fetches that player\'s latest game, while stale legacy goal storage is ignored', async () => {
    window.localStorage.setItem('dota2ai.coach.goal', JSON.stringify(legacyGoal(86745912)));
    home();
    await new Promise((r) => setTimeout(r, 20));
    expect(recent).not.toHaveBeenCalled();
    cleanup(); recent.mockClear();

    window.localStorage.setItem('dota2ai.coach.account', '12345678');
    home();
    await waitFor(() => expect(recent).toHaveBeenCalledWith('12345678'));
  });

  it('zero mechanical KPIs on home: no LatestGoal prompt, creation UI, or GoalNavBadge even with stale goal storage', async () => {
    const noGoal = home();
    expect(noGoal.container.querySelector('.cx-goal-nav')).toBeNull();
    expect(screen.queryByRole('button', { name: /Make this my next-game goal|设为下局目标/ })).toBeNull();
    noGoal.unmount();

    window.localStorage.setItem('dota2ai.coach.account', '86745912');
    window.localStorage.setItem('dota2ai.coach.goal', JSON.stringify(legacyGoal(86745912)));
    recent.mockResolvedValueOnce({
      account_id: 86745912,
      empty_hint: null,
      matches: [{
        match_id: 9099999999,
        start_time: 1795000000,
        duration: 2400,
        hero: { id: 38, en: 'Beastmaster', zh: '兽王', icon: null },
        slot: 1,
        radiant: true,
        won: true,
        kda: [8, 3, 14],
        mode: { en: 'All Pick', zh: '全英雄选择' },
        ranked: true,
      }],
    });
    const { container } = home();
    await waitFor(() => expect(screen.getByText('Beastmaster')).toBeTruthy());
    // Home latest-game card no longer renders a mechanical goal check card, fetches scoreboard, or shows GoalNavBadge.
    expect(container.querySelector('.cx-latest-goal-card')).toBeNull();
    expect(container.querySelector('.cx-goal-nav')).toBeNull();
    expect(container.querySelector('.cx-goal-pill')).toBeNull();
    expect(scoreboard).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Make this my next-game goal|设为下局目标/ })).toBeNull();
  });
});

describe('home: what happens next', () => {
  it('explains the four steps of a review and what the coach cannot see, without sample numbers', () => {
    const { container } = home();
    const how = container.querySelector('.hm-how') as HTMLElement;
    expect(within(how).getByRole('heading', { name: 'What happens next' })).toBeTruthy();
    expect([...how.querySelectorAll('.hm-how-steps strong')].map((x) => x.textContent)).toEqual(['Pick your hero', 'The coach reads the replay', 'You get the review', 'Ask about any moment']);
    expect(how.textContent).toContain('the coach says it cannot see');
    expect(scoreboard).not.toHaveBeenCalled();
    expect(container.querySelector('.hm-live')).toBeNull();
  });
});

describe('home: self-hosted web experience', () => {
  it('does not expose the upstream DSH plugin or hosted MCP/CLI endpoints', () => {
    const { container } = home();
    expect(container.querySelector('.hm-ways')).toBeNull();
    expect(container.textContent).not.toContain('dota2.ai');
    expect(container.textContent).not.toContain('@kilocean');
    expect(container.textContent).not.toContain('qianhaoq');
  });
});

describe('home: project feedback', () => {
  it('links to this fork and opens the feedback form without upstream maintainer contacts', () => {
    const { container } = home();
    const feedback = container.querySelector('.hm-feedback') as HTMLElement;
    expect(within(feedback).getByRole('link', { name: 'Project repository' }).getAttribute('href')).toBe('https://github.com/JasonSecurity/dota2-ai-es');
    expect(within(feedback).queryByRole('link', { name: /@kilocean/ })).toBeNull();
    expect(within(feedback).getByRole('button', { name: 'Leave a message' })).toBeTruthy();
    fireEvent.click(within(feedback).getByRole('button', { name: 'Leave a message' }));
    expect(within(feedback).getByRole('textbox', { name: 'Your message' })).toBeTruthy();
  });
});

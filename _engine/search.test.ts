import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'bun:test';

function setup(value = '') {
    const calls: string[] = [];
    const listeners: Record<string, (event: any) => void> = {};
    const input = {
        value, placeholder: '', style: { visibility: '' },
        tagName: 'INPUT',
        focus: () => calls.push('focus'), select: () => calls.push('select'), blur: () => calls.push('blur'),
    };
    const page: { activeElement: unknown } = { activeElement: null };
    const posts = Array.from({ length: 3 }, (_, i) => {
        const link = {
            tagName: 'A',
            focus: () => { page.activeElement = link; calls.push(`post ${i + 1}`); },
        };
        return { style: { display: '' }, querySelector: () => link };
    });
    const context = vm.createContext({
        ri: { alpha: [1, 2], alphabet: [1], beta: [1, 3], гамма: [2] },
        nb_posts: 3,
        document: {
            get activeElement() { return page.activeElement; },
            addEventListener(type: string, listener: (event: any) => void) {
                listeners[type] = listener;
            },
            getElementById(id: string) {
                return id === 'search' ? input : posts[Number(id.slice(5)) - 1];
            },
        },
    });
    vm.runInContext(fs.readFileSync(path.join(import.meta.dir, '_includes/search.js'), 'utf8'), context);
    return {
        context, input, calls,
        press(event: object) {
            let prevented = false;
            listeners.keydown({
                target: { tagName: 'BODY' }, preventDefault: () => { prevented = true; }, ...event,
            });
            return prevented;
        },
        visible: () => posts.flatMap((post, i) => post.style.display === 'none' ? [] : [i + 1]),
    };
}

test('unmatched queries hide all posts, and clearing restores them', () => {
    const { context, visible } = setup();
    context.filter('no-such-word');
    assert.deepEqual(visible(), []);
    context.filter('');
    assert.deepEqual(visible(), [1, 2, 3]);
});

test('search is case-insensitive, supports substrings and Cyrillic, and requires every word', () => {
    const { context, visible } = setup();
    const cases: Array<[string, number[]]> = [
        ['ALP', [1, 2]], ['alpha beta', [1]], ['alpha\tbeta', [1]],
        ['alpha no-such-word', []], ['no-such-word alpha', []],
        ['ГАМ', [2]], ['  a  ', [1, 2, 3]],
    ];
    for (const [query, expected] of cases) {
        context.filter(query);
        assert.deepEqual(visible(), expected, query);
    }
});

test('the search hint is a placeholder, not editable query text', () => {
    const { context, input, visible } = setup();
    context.init_search('search');
    assert.equal(input.placeholder, 'search');
    assert.equal(input.value, '');
    assert.equal(input.style.visibility, 'visible');
    assert.deepEqual(visible(), [1, 2, 3]);
    input.value = 'beta';
    context.init_search('search');
    assert.equal(input.value, 'beta');
    assert.deepEqual(visible(), [1, 3]);
});

test('a restored query is preserved and applied during initialization', () => {
    const { context, input, visible } = setup('alpha');
    context.init_search('search');
    assert.equal(input.value, 'alpha');
    assert.deepEqual(visible(), [1, 2]);
});

test('"/" focuses the search and is not typed into it', () => {
    for (const event of [{ key: '/' }, { key: '/', shiftKey: true }, { key: '.', code: 'Slash' }]) {
        const { context, calls, press } = setup('alpha');
        context.init_search('search');
        assert.equal(press(event), true);
        assert.deepEqual(calls, ['focus', 'select']);
    }
});

test('other keys, shortcuts and typing in editable elements do not trigger the search', () => {
    const { context, calls, press } = setup();
    context.init_search('search');
    const ignored = [
        { key: 'a' }, { key: '.', code: 'Period' },
        { key: '/', ctrlKey: true }, { key: '/', metaKey: true }, { key: '/', altKey: true },
        { key: '/', target: { tagName: 'INPUT' } }, { key: '/', target: { tagName: 'TEXTAREA' } },
        { key: '/', target: { tagName: 'DIV', isContentEditable: true } },
    ];
    for (const event of ignored) assert.equal(press(event), false, JSON.stringify(event));
    assert.deepEqual(calls, []);
});

test('"j" and "k" move through visible posts, newest first, and stop at the ends', () => {
    for (const [next, previous] of [['j', 'k'], ['о', 'л']]) {
        const { context, calls, press } = setup('beta');
        context.init_search('search');
        for (const key of [next, next, next, previous, previous]) assert.equal(press({ key }), true);
        assert.deepEqual(calls, ['post 3', 'post 1', 'post 3']);
    }
});

test('letters are typed into the search, and Enter goes to the first result', () => {
    const { context, input, calls, press } = setup('alpha');
    context.init_search('search');
    for (const key of ['j', 'k', '/']) assert.equal(press({ key, target: input }), false);
    assert.equal(press({ key: 'Enter', target: input }), true);
    assert.deepEqual(calls, ['post 2']);
    assert.equal(press({ key: 'Enter', target: { tagName: 'A' } }), false);
});

test('Escape clears the search and shows all posts', () => {
    const { context, input, visible, press } = setup('beta');
    context.init_search('search');
    assert.equal(press({ key: 'Escape' }), true);
    assert.equal(input.value, '');
    assert.deepEqual(visible(), [1, 2, 3]);
    assert.equal(press({ key: 'Escape' }), false);
});

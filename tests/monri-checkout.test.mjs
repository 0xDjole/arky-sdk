import assert from 'node:assert/strict';
import test from 'node:test';
import { mountCheckoutAction, MonriCheckoutError } from '../dist/index.js';

const paymentId = '3e6b7f70-4d2f-4f0e-9b7b-5d3b6c0a51d2';
const action = {
  type: 'monri_components',
  environment: 'test', authenticity_token: 'test-token', client_secret: 'test-session-secret', save_card: false,
  runs_on: { type: 'provider' },
};
const billing = {
  full_name: 'Test Buyer', address: 'Test Street 1', city: 'Sarajevo', zip: '71000',
  phone: '+38761123456', country: 'BA', email: 'buyer@example.test',
};
const nativeBilling = {
  fullName: 'Test Buyer', address: 'Test Street 1', city: 'Sarajevo', zip: '71000',
  phone: '+38761123456', country: 'BA', email: 'buyer@example.test',
};

test('Monri Components uses hosted card entry for the named payment and one deliberate submit, never browser cash proof', async (t) => {
  const descriptors = new Map(['window', 'document'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  let native;
  const target = { isConnected: true, children: [], appendChild(child) { child.parent = this; this.children.push(child); } };
  const script = { src: 'https://ipgtest.monri.com/dist/components.js' };
  const document = {
    scripts: [script],
    querySelector: (selector) => selector === '#payment' ? target : null,
    head: { appendChild() { assert.fail('A preloaded official script must not be loaded again'); } },
    createElement(tag) {
      assert.equal(tag, 'div');
      return { id: '', remove() { this.parent.children = this.parent.children.filter((child) => child !== this); } };
    },
  };
  const window = {
    location: { protocol: 'https:' }, setTimeout, clearTimeout,
    Monri(token) {
      assert.equal(token, action.authenticity_token);
      return {
        components(options) {
          assert.deepEqual(options, { clientSecret: action.client_secret });
          return { create(type, options) {
            assert.equal(type, 'card');
            assert.deepEqual(options, { tokenizePan: native.tokenizePan, tokenizePanOffered: false, showInstallmentsSelection: false });
            return native.card;
          } };
        },
        async confirmPayment(card, details) {
          assert.equal(card, native.card);
          native.calls.push(details);
          return native.respond();
        },
      };
    },
  };
  for (const [name, value] of Object.entries({ window, document })) Object.defineProperty(globalThis, name, { configurable: true, value });
  t.after(() => {
    for (const [name, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });
  const hasCode = (code) => (error) => error instanceof MonriCheckoutError && error.code === code;
  const setup = (respond = () => ({ result: { status: 'approved', order_number: paymentId } })) => {
    native = {
      calls: [], respond, changed: null, tokenizePan: false,
      card: {
        mount(id) { assert.equal(id, target.children.at(-1).id); assert.match(id, /^simulated-monri-\d+$/); },
        onChange(listener) { native.changed = listener; },
      },
    };
  };

  await t.test('invalid actions and insecure origins cannot initialize card entry', async () => {
    await assert.rejects(mountCheckoutAction({ action: { ...action, merchant_key: 'private' }, element: target, payment_id: paymentId }), hasCode('invalid_action'));
    const { save_card: _saveCard, ...withoutSaveCard } = action;
    await assert.rejects(mountCheckoutAction({ action: withoutSaveCard, element: target, payment_id: paymentId }), hasCode('invalid_action'));
    await assert.rejects(mountCheckoutAction({ action: { ...action, save_card: 'true' }, element: target, payment_id: paymentId }), hasCode('invalid_action'));
    await assert.rejects(mountCheckoutAction({ action: { ...action, payment_id: paymentId }, element: target, payment_id: paymentId }), hasCode('invalid_action'));
    const { runs_on: _runsOn, ...withoutRunsOn } = action;
    await assert.rejects(mountCheckoutAction({ action: withoutRunsOn, element: target, payment_id: paymentId }), hasCode('invalid_action'));
    await assert.rejects(mountCheckoutAction({ action: { ...action, runs_on: { type: 'elsewhere' } }, element: target, payment_id: paymentId }), hasCode('invalid_action'));
    await assert.rejects(mountCheckoutAction({ action: { ...action, runs_on: { type: 'simulator' } }, element: target, payment_id: paymentId }), hasCode('invalid_action'));
    await assert.rejects(mountCheckoutAction({ action, element: target }), /needs the payment_id of the payment it pays/);
    await assert.rejects(mountCheckoutAction({ action, element: target, payment_id: '' }), /needs the payment_id of the payment it pays/);
    window.location.protocol = 'http:';
    await assert.rejects(mountCheckoutAction({ action, element: target, payment_id: paymentId }), hasCode('unavailable'));
    window.location.protocol = 'https:';
    document.scripts = [];
    await assert.rejects(mountCheckoutAction({ action, element: target, payment_id: paymentId }), hasCode('unavailable'));
    document.scripts = [script];
    assert.equal(target.children.length, 0);
  });

  await t.test('mount and field validation never submit; only valid billing can submit once', async () => {
    setup();
    let completed = 0;
    const errors = [];
    const mounted = await mountCheckoutAction({
      action,
      element: '#payment',
      payment_id: paymentId,
      onComplete: () => { completed += 1; },
      onValidationError: (error) => errors.push(error),
    });
    assert.equal(mounted.type, 'monri_components');
    assert.equal(native.calls.length, 0);
    native.changed({ error: { message: 'untrusted provider payload' } });
    native.changed({ error: null });
    assert.equal(errors.length, 2);
    assert.ok(hasCode('invalid_card')(errors[0]));
    assert.equal(errors[0].message.includes('untrusted'), false);
    assert.equal(errors[1], null);
    await assert.rejects(mounted.confirm({ ...billing, full_name: '' }), hasCode('invalid_details'));
    await assert.rejects(mounted.confirm({ ...nativeBilling }), hasCode('invalid_details'));
    assert.equal(native.calls.length, 0);
    assert.equal(await mounted.confirm({ ...billing, unknown: 'must not be forwarded' }), undefined);
    assert.deepEqual(native.calls, [{ ...nativeBilling, orderInfo: `ARKY payment ${paymentId}` }]);
    assert.equal(completed, 1);
    await assert.rejects(mounted.confirm(billing), hasCode('already_submitted'));
    assert.equal(native.calls.length, 1);
    mounted.destroy();
    native.changed({ error: { message: 'late event' } });
    assert.equal(errors.length, 2);
    assert.equal(target.children.length, 0);
  });

  await t.test('ambiguous or mismatched native results never report completion or permit another submit', async () => {
    for (const respond of [
      () => { throw new Error('private transport body'); },
      () => ({ error: { message: 'private response body' } }),
      () => ({ result: { status: 'approved', order_number: 'different-payment' } }),
      () => ({ result: { status: 'unknown', order_number: paymentId } }),
      () => null,
    ]) {
      setup(respond);
      let completed = 0;
      const mounted = await mountCheckoutAction({ action, element: target, payment_id: paymentId, onComplete: () => { completed += 1; } });
      await assert.rejects(mounted.confirm(billing), (error) => hasCode('unknown_result')(error) && !error.message.includes('private'));
      await assert.rejects(mounted.confirm(billing), hasCode('already_submitted'));
      assert.equal(native.calls.length, 1);
      assert.equal(completed, 0);
      mounted.destroy();
    }
  });

  await t.test('definite decline requests the same authoritative read rather than reporting paid', async () => {
    setup(() => ({ result: { status: 'declined', order_number: paymentId } }));
    let completed = 0;
    const mounted = await mountCheckoutAction({ action, element: target, payment_id: paymentId, onComplete: () => { completed += 1; } });
    assert.equal(await mounted.confirm(billing), undefined);
    assert.equal(completed, 1);
    assert.equal(native.calls.length, 1);
    mounted.unmount();
    await assert.rejects(mounted.confirm(billing), hasCode('unavailable'));
  });

  await t.test('concurrent submit and completion after disposal cannot duplicate the native request', async () => {
    let finish;
    setup(() => new Promise((resolve) => { finish = resolve; }));
    let completed = 0;
    const mounted = await mountCheckoutAction({ action, element: target, payment_id: paymentId, onComplete: () => { completed += 1; } });
    const pending = mounted.confirm(billing);
    await assert.rejects(mounted.confirm(billing), hasCode('already_submitted'));
    mounted.destroy();
    finish({ result: { status: 'approved', order_number: paymentId } });
    await pending;
    assert.equal(completed, 0);
    assert.equal(native.calls.length, 1);
    assert.equal(target.children.length, 0);
  });

  await t.test('an accepted save-card request tokenizes the card for the same payment only', async () => {
    setup();
    native.tokenizePan = true;
    let completed = 0;
    const mounted = await mountCheckoutAction({ action: { ...action, save_card: true }, element: target, payment_id: paymentId, onComplete: () => { completed += 1; } });
    assert.equal(await mounted.confirm(billing), undefined);
    assert.deepEqual(native.calls, [{ ...nativeBilling, orderInfo: `ARKY payment ${paymentId}` }]);
    assert.equal(completed, 1);
    mounted.destroy();
    assert.equal(target.children.length, 0);
  });

  await t.test('a page cannot mix native provider environments or mount into a missing container', async () => {
    await assert.rejects(mountCheckoutAction({ action: { ...action, environment: 'live' }, element: target, payment_id: paymentId }), hasCode('unavailable'));
    await assert.rejects(mountCheckoutAction({ action, element: '#missing', payment_id: paymentId }), hasCode('unavailable'));
    target.isConnected = false;
    await assert.rejects(mountCheckoutAction({ action, element: target, payment_id: paymentId }), hasCode('unavailable'));
    assert.equal(target.children.length, 0);
  });
});

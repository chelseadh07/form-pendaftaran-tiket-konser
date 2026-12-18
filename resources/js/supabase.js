import { createClient } from '@supabase/supabase-js';

const supabaseApp = document.querySelector('[data-supabase-app]');
const supabaseUrl = supabaseApp?.dataset.supabaseUrl;
const supabasePublishableKey = supabaseApp?.dataset.supabaseKey;
const supabaseAuthRedirectUrl = supabaseApp?.dataset.authRedirectUrl;
const tableName = 'concert_ticket_registrations';

const authForm = document.querySelector('#auth-form');
const authEmail = document.querySelector('#auth-email');
const authPassword = document.querySelector('#auth-password');
const authMessage = document.querySelector('#auth-message');
const signUpButton = document.querySelector('#sign-up-button');
const googleSignInButton = document.querySelector('#google-sign-in-button');
const emailConfirmationNotice = document.querySelector('#email-confirmation-notice');
const signOutButton = document.querySelector('#sign-out-button');
const signedInPanel = document.querySelector('#signed-in');
const accountEmail = document.querySelector('#account-email');
const registrationsPanel = document.querySelector('#registrations-panel');
const registrationForm = document.querySelector('#registration-form');
const registrationList = document.querySelector('#registration-list');
const registrationMessage = document.querySelector('#registration-message');
const realtimeStatus = document.querySelector('#realtime-status');
const saveRegistrationButton = document.querySelector('#save-registration-button');
const emailConfirmed = new URLSearchParams(window.location.search).get('email_confirmed') === '1';

let supabase;
let currentUser = null;
let realtimeChannel = null;

function showMessage(element, message, isError = false) {
    element.textContent = message;
    element.dataset.error = String(isError);
}

function displayError(element, error) {
    showMessage(element, error instanceof Error ? error.message : String(error), true);
}

if (emailConfirmed) {
    showMessage(emailConfirmationNotice, 'Email confirmed successfully. You can now sign in.');
    emailConfirmationNotice.hidden = false;
}

function formatPrice(amount) {
    return new Intl.NumberFormat('en-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(amount);
}

function createTextField(labelText, fieldName, value, maxLength, type = 'text') {
    const label = document.createElement('label');
    const input = document.createElement('input');

    label.textContent = labelText;
    input.name = fieldName;
    input.type = type;
    input.value = value;
    input.maxLength = maxLength;
    input.required = true;
    label.append(input);

    return label;
}

function createSelectField(labelText, fieldName, choices, selectedValue) {
    const label = document.createElement('label');
    const select = document.createElement('select');

    label.textContent = labelText;
    select.name = fieldName;
    select.required = true;

    for (const choice of choices) {
        const option = document.createElement('option');
        option.value = choice.value;
        option.textContent = choice.label;
        option.selected = choice.value === selectedValue;
        select.append(option);
    }

    label.append(select);

    return label;
}

function renderRegistrations(registrations) {
    registrationList.replaceChildren();

    if (registrations.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'empty';
        emptyMessage.textContent = 'No registrations yet. Add one above to get started.';
        registrationList.append(emptyMessage);
        return;
    }

    for (const registration of registrations) {
        const order = document.createElement('article');
        order.className = 'order';

        const details = document.createElement('div');
        const title = document.createElement('h3');
        title.textContent = `${registration.name} · ${registration.ticket_type.toUpperCase()}`;
        const ticketDetails = document.createElement('p');
        ticketDetails.textContent = `${registration.quantity} ${registration.quantity === 1 ? 'ticket' : 'tickets'} · ${formatPrice(registration.total_price)}`;
        const contactDetails = document.createElement('p');
        contactDetails.textContent = `${registration.email} · ${registration.phone}`;
        const createdAt = document.createElement('p');
        createdAt.textContent = new Date(registration.created_at).toLocaleString();
        details.append(title, ticketDetails, contactDetails, createdAt);

        const editDetails = document.createElement('details');
        editDetails.className = 'edit-registration';
        const editSummary = document.createElement('summary');
        editSummary.textContent = 'Edit registration';

        const editForm = document.createElement('form');
        editForm.className = 'edit-form';
        editForm.dataset.registrationId = registration.id;

        const editFields = document.createElement('div');
        editFields.className = 'form-grid';
        editFields.append(
            createTextField('Full name', 'name', registration.name, 120),
            createTextField('WhatsApp number', 'phone', registration.phone, 24, 'tel'),
            createSelectField('Ticket type', 'ticket_type', [
                { value: 'regular', label: 'Regular · IDR 150,000' },
                { value: 'vip', label: 'VIP · IDR 350,000' },
            ], registration.ticket_type),
            createSelectField('Number of tickets', 'quantity', Array.from({ length: 4 }, (_, index) => {
                const quantity = index + 1;

                return {
                    value: String(quantity),
                    label: `${quantity} ${quantity === 1 ? 'ticket' : 'tickets'}`,
                };
            }), String(registration.quantity)),
        );

        const editNote = document.createElement('p');
        editNote.className = 'edit-note';
        editNote.textContent = 'Email stays linked to your account. The ticket total recalculates automatically.';

        const editActions = document.createElement('div');
        editActions.className = 'actions';
        const updateButton = document.createElement('button');
        updateButton.type = 'submit';
        updateButton.textContent = 'Save changes';
        editActions.append(updateButton);

        editForm.append(editFields, editNote, editActions);
        editDetails.append(editSummary, editForm);
        details.append(editDetails);

        const deleteButton = document.createElement('button');
        deleteButton.className = 'secondary';
        deleteButton.type = 'button';
        deleteButton.dataset.registrationId = registration.id;
        deleteButton.textContent = 'Cancel';
        deleteButton.setAttribute('aria-label', `Cancel registration for ${registration.name}`);

        order.append(details, deleteButton);
        registrationList.append(order);
    }
}

async function loadRegistrations() {
    if (!currentUser) {
        return;
    }

    const { data, error } = await supabase
        .from(tableName)
        .select('id, name, email, phone, ticket_type, quantity, total_price, created_at')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false });

    if (error) {
        throw error;
    }

    renderRegistrations(data);
}

async function syncUser(user) {
    if (currentUser?.id === user?.id) {
        return;
    }

    if (realtimeChannel) {
        const removalStatus = await supabase.removeChannel(realtimeChannel);
        realtimeChannel = null;

        if (removalStatus !== 'ok') {
            throw new Error(`Could not close the previous Realtime channel: ${removalStatus}`);
        }
    }

    currentUser = user;
    authForm.hidden = Boolean(user);
    signedInPanel.hidden = !user;
    registrationsPanel.hidden = !user;
    authEmail.value = user?.email ?? '';

    if (emailConfirmed) {
        emailConfirmationNotice.hidden = false;
        showMessage(
            emailConfirmationNotice,
            user
                ? 'Email confirmed successfully. You are signed in and can continue to book tickets.'
                : 'Email confirmed successfully. You can now sign in.',
        );
    }

    if (!user) {
        accountEmail.textContent = '';
        registrationList.replaceChildren();
        showMessage(realtimeStatus, '');
        return;
    }

    accountEmail.textContent = user.email ?? 'Authenticated account';
    showMessage(authMessage, '');
    showMessage(registrationMessage, '');

    await loadRegistrations();

    const refreshRegistrations = () => {
        void loadRegistrations().catch((error) => displayError(registrationMessage, error));
    };

    realtimeChannel = supabase
        .channel(`concert-ticket-registrations-${user.id}`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: tableName,
                filter: `user_id=eq.${user.id}`,
            },
            refreshRegistrations,
        )
        .on(
            'postgres_changes',
            {
                event: 'UPDATE',
                schema: 'public',
                table: tableName,
                filter: `user_id=eq.${user.id}`,
            },
            refreshRegistrations,
        )
        .subscribe((status, error) => {
            if (status === 'SUBSCRIBED') {
                showMessage(realtimeStatus, 'Realtime connected. New registrations and edits will appear automatically.');
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                displayError(realtimeStatus, error ?? new Error(`Realtime subscription ${status.toLowerCase()}.`));
            } else if (status === 'CLOSED') {
                showMessage(realtimeStatus, 'Realtime connection closed.', true);
            }
        });
}

async function signUp() {
    if (!authForm.reportValidity()) {
        return;
    }

    showMessage(authMessage, 'Creating your account...');
    const confirmationRedirectUrl = new URL(
        supabaseAuthRedirectUrl || `${window.location.origin}/supabase`,
    );
    confirmationRedirectUrl.searchParams.set('email_confirmed', '1');

    const { data, error } = await supabase.auth.signUp({
        email: authEmail.value.trim(),
        password: authPassword.value,
        options: {
            emailRedirectTo: confirmationRedirectUrl.toString(),
        },
    });

    if (error) {
        throw error;
    }

    if (!data.session) {
        showMessage(authMessage, 'Account created. Check your email to confirm it, then sign in.');
    } else {
        showMessage(authMessage, 'Account created and signed in.');
    }
}

authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showMessage(authMessage, 'Signing in...');

    try {
        const { error } = await supabase.auth.signInWithPassword({
            email: authEmail.value.trim(),
            password: authPassword.value,
        });

        if (error) {
            throw error;
        }
    } catch (error) {
        displayError(authMessage, error);
    }
});

signUpButton.addEventListener('click', async () => {
    try {
        await signUp();
    } catch (error) {
        displayError(authMessage, error);
    }
});

googleSignInButton.addEventListener('click', async () => {
    googleSignInButton.disabled = true;
    showMessage(authMessage, 'Redirecting to Google...');

    try {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: new URL('/supabase', window.location.origin).toString(),
            },
        });

        if (error) {
            throw error;
        }
    } catch (error) {
        displayError(authMessage, error);
        googleSignInButton.disabled = false;
    }
});

signOutButton.addEventListener('click', async () => {
    try {
        const { error } = await supabase.auth.signOut();

        if (error) {
            throw error;
        }

        showMessage(authMessage, 'You have signed out.');
    } catch (error) {
        displayError(authMessage, error);
    }
});

registrationForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    saveRegistrationButton.disabled = true;
    showMessage(registrationMessage, 'Saving your registration...');

    try {
        if (!currentUser?.email) {
            throw new Error('Your signed-in account needs a confirmed email address to register.');
        }

        const { error } = await supabase.from(tableName).insert({
            user_id: currentUser.id,
            name: document.querySelector('#buyer-name').value.trim(),
            email: currentUser.email,
            phone: document.querySelector('#buyer-phone').value.trim(),
            ticket_type: document.querySelector('#ticket-type').value,
            quantity: Number(document.querySelector('#ticket-quantity').value),
        });

        if (error) {
            throw error;
        }

        registrationForm.reset();
        await loadRegistrations();
        showMessage(registrationMessage, 'Registration saved. Realtime will keep this list in sync.');
    } catch (error) {
        displayError(registrationMessage, error);
    } finally {
        saveRegistrationButton.disabled = false;
    }
});

registrationList.addEventListener('submit', async (event) => {
    const editForm = event.target.closest('form[data-registration-id]');

    if (!editForm || !currentUser) {
        return;
    }

    event.preventDefault();
    const updateButton = editForm.querySelector('button[type="submit"]');
    updateButton.disabled = true;
    showMessage(registrationMessage, 'Updating your registration...');

    try {
        const formData = new FormData(editForm);
        const name = formData.get('name');
        const phone = formData.get('phone');
        const ticketType = formData.get('ticket_type');
        const quantity = formData.get('quantity');

        if ([name, phone, ticketType, quantity].some((value) => typeof value !== 'string')) {
            throw new Error('Complete all ticket details before saving.');
        }

        const updatedName = name.trim();
        const updatedPhone = phone.trim();

        if (!updatedName || !updatedPhone) {
            throw new Error('Full name and WhatsApp number are required.');
        }

        const { data, error } = await supabase
            .from(tableName)
            .update({
                name: updatedName,
                phone: updatedPhone,
                ticket_type: ticketType,
                quantity: Number(quantity),
            })
            .eq('id', editForm.dataset.registrationId)
            .eq('user_id', currentUser.id)
            .select('id')
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {
            throw new Error('This registration could not be found or you do not have permission to edit it.');
        }

        await loadRegistrations();
        showMessage(registrationMessage, 'Registration updated. The ticket total was recalculated.');
    } catch (error) {
        displayError(registrationMessage, error);
    } finally {
        updateButton.disabled = false;
    }
});

registrationList.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-registration-id]');

    if (!button || !currentUser || !window.confirm('Cancel this ticket registration?')) {
        return;
    }

    button.disabled = true;

    try {
        const { error } = await supabase
            .from(tableName)
            .delete()
            .eq('id', button.dataset.registrationId)
            .eq('user_id', currentUser.id);

        if (error) {
            throw error;
        }

        await loadRegistrations();
        showMessage(registrationMessage, 'Registration cancelled.');
    } catch (error) {
        button.disabled = false;
        displayError(registrationMessage, error);
    }
});

if (!supabaseUrl || !supabasePublishableKey) {
    showMessage(authMessage, 'Supabase is not configured. Set SUPABASE_URL and SUPABASE_KEY in .env.', true);
    authForm.querySelectorAll('button').forEach((button) => {
        button.disabled = true;
    });
    signOutButton.disabled = true;
    saveRegistrationButton.disabled = true;
} else {
    supabase = createClient(supabaseUrl, supabasePublishableKey, {
        realtime: {
            params: {
                eventsPerSecond: 10,
            },
        },
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        window.setTimeout(() => {
            void syncUser(session?.user ?? null).catch((error) => {
                displayError(authMessage, error);
            });
        }, 0);
    });

    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
        if (error) {
            throw error;
        }

        await syncUser(session?.user ?? null);
    }).catch((error) => displayError(authMessage, error));

    window.addEventListener('beforeunload', () => {
        subscription.unsubscribe();

        if (realtimeChannel) {
            void supabase.removeChannel(realtimeChannel);
        }
    });
}

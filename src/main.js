document.addEventListener('DOMContentLoaded', async () => {
    const elements = {
        textInput: document.getElementById('text-input'),
        submitButton: document.getElementById('submit-button'),
        fileInput: document.getElementById('file-input'),
        dropZone: document.getElementById('drop-zone'),
        output: document.getElementById('output'),
        linesCheckbox: document.getElementById('lines'),
        wordsCheckbox: document.getElementById('words'),
        bytesCheckbox: document.getElementById('bytes'),
        charsCheckbox: document.getElementById('chars'),
    };

    elements.fileInput.style.display = 'none';

    setupTabs();
    setupTextSubmission(elements);
    setupFileBrowserClick(elements);
    setupDragPrevention();
    const unlisteners = await setupDragAndDrop(elements);

    window.addEventListener('beforeunload', () => {
        unlisteners.forEach(unlisten => unlisten());
    });
});


function setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            clearOutput();
            tabButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');

            document.querySelectorAll('.tab-content').forEach(content => {
                content.style.display = 'none';
                content.classList.remove('active');
            });

            const targetTab = document.getElementById(`${button.dataset.tab}-tab`);
            targetTab.classList.add('active');
            targetTab.style.display = 'block';
            targetTab.style.opacity = '0';
            setTimeout(() => {
                targetTab.style.opacity = '1';
            }, 10);
        });
    });
}

function setupTextSubmission(elements) {
    elements.submitButton.addEventListener('click', async () => {
        clearOutput();
        let input = elements.textInput.value + '\n';
        if (!input) return;

        const flags = getFlags();
        await processInputText(input, elements.output, flags);
        elements.textInput.value = '';
    });
}


function setupFileBrowserClick(elements) {
    elements.dropZone.addEventListener('click', async () => {
        try {
            clearOutput();
            const paths = await window.__TAURI__.dialog.open({
                multiple: true,
                directory: false
            });
            if (paths) {
                const flags = getFlags();
                await processFiles(elements.output, Array.isArray(paths) ? paths : [paths], flags);
            }
        } catch (error) {
            appendToOutput(elements.output, `Error opening files: ${error}`);
        }
    });
}

function getFlags() {
    const flags = [];
    const linesCheckbox = document.getElementById('lines');
    const wordsCheckbox = document.getElementById('words');
    const bytesCheckbox = document.getElementById('bytes');
    const charsCheckbox = document.getElementById('chars');
    if (linesCheckbox.checked) flags.push('-l');
    if (wordsCheckbox.checked) flags.push('-w');
    if (bytesCheckbox.checked) flags.push('-c');
    if (charsCheckbox.checked) flags.push('-m');
    return flags;
}

function setupDragPrevention() {
    document.addEventListener('dragover', (e) => e.preventDefault());
    document.addEventListener('drop', (e) => e.preventDefault());
}

async function setupDragAndDrop({ dropZone, output }) {
    const unlistenDrop = await window.__TAURI__.event.listen('tauri://drag-drop', async (event) => {
        const { paths, position } = event.payload;
        const elementAtPos = document.elementFromPoint(position.x, position.y);
        if (dropZone.contains(elementAtPos) && paths && paths.length > 0) {
            const flags = getFlags();
            await processFiles(output, paths, flags);
        }
        dropZone.classList.remove('dragover');
    });

    const unlistenOver = await window.__TAURI__.event.listen('tauri://drag-over', (event) => {
        const { position } = event.payload;
        const elementAtPos = document.elementFromPoint(position.x, position.y);
        dropZone.classList.toggle('dragover', dropZone.contains(elementAtPos));
    });

    const unlistenLeave = await window.__TAURI__.event.listen('tauri://drag-leave', () => {
        dropZone.classList.remove('dragover');
    });

    return [unlistenDrop, unlistenOver, unlistenLeave];
}

async function processInputText(input, output, flags) {
    try {
        const result = await window.__TAURI__.core.invoke('count_input_text', { input, flags });
        await renderCount(result, output, flags);
    } catch (error) {
        appendToOutput(output, `Error processing input text: ${error}`);
    }
}

async function processFiles(output, paths, flags) {
    try {
        const result = await window.__TAURI__.core.invoke('count_files', { files: paths, flags });
        await renderCount(result, output, flags);
    } catch (error) {
        appendToOutput(output, `Error processing files: ${error}`);
    }
}

async function renderCount(result, output, flags) {
    const flagToHeader = {
        '-l': 'Lines',
        '-w': 'Words',
        '-c': 'Bytes',
        '-m': 'Chars'
    };

    const orderedFlags = ['-l', '-w', '-c', '-m'].filter(f => flags.includes(f));
    const numColumns = orderedFlags.length;
    const activeHeaders = orderedFlags.map(f => flagToHeader[f]);
    activeHeaders.push('Source');

    const lines = result.split('\n').filter(l => l.trim());
    if (lines.length === 0) return;

    const table = document.createElement('table');
    const headerRow = table.insertRow();
    activeHeaders.forEach(h => {
        const th = document.createElement('th');
        th.textContent = h;
        headerRow.appendChild(th);
    });

    lines.forEach(line => {
        const parts = line.trim().split(/\s+/).filter(p => p);
        const row = table.insertRow();

        for (let i = 0; i < numColumns; i++) {
            const td = row.insertCell();
            td.textContent = parts[i] || '';
        }

        const name = parts.slice(numColumns).join(' ');
        const nameTd = row.insertCell();
        nameTd.textContent = name || '';

        if (name === 'total') {
            row.style.fontWeight = 'bold';
        }
    });

    output.appendChild(table);
    output.scrollTop = output.scrollHeight;
    output.style.display = 'block';
    document.querySelector('.tab-content.active').style.display = 'none';
}

function clearOutput() {
    const output = document.getElementById('output');
    output.style.display = 'none';
    output.innerHTML = '';
}

function appendToOutput(output, text) {
    output.innerText += text + '\n';
    output.scrollTop = output.scrollHeight;
}

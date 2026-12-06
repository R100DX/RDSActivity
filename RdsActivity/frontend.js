/// RDSActivity v1.3.1 https://github.com/R100DX/RDSActivity ///

(function () {
    'use strict';

    // ── Options ──────────────────────────────────────────────
    const SHOW_RDS_ICON    = true;   // RDS icon next to the stereo indicator
    const SHOW_STEREO_FILL = true;   // stereo fill on the signal chart
    const USE_THEME_COLOR  = true;   // default for "Sync Chart Colors" (the Settings toggle overrides it)

    const BUFFER_SIZE = 1;           // Number of samples used to average the signal value on the chart.
                                     // 1 = raw (no averaging), higher values produce a smoother line.
                                     // null = disabled (use default averaging from main.js).

    const FIX_MAX_POINTS = true;     // Keep more points than main.js's hardcoded 400 so the left edge doesn't flicker.
                                     // true  = limit based on chart duration and frameRate (extra margin).
                                     // false = keep the original limit of 400.
    // ─────────────────────────────────────────────────────────

    const COLOR_STEREO_FILL_DEFAULT = 'rgba(0, 130, 70, 0.35)';
    const COLOR_RDS_FILL_DEFAULT    = 'rgba(0, 210, 120, 0.30)';

    const LABEL_STEREO = 'Signal Stereo';
    const LABEL_RDS    = 'Signal RDS';
    const STORAGE_KEY  = 'rdsActivity_useThemeColor';

    const AVG_SIZE = BUFFER_SIZE === null ? null : Math.max(1, BUFFER_SIZE | 0);

    function isThemeColorEnabled() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored === null) return USE_THEME_COLOR;
            return stored === 'true';
        } catch (e) {
            return USE_THEME_COLOR;
        }
    }

    function getThemeColors() {
        const defaults = { stereo: COLOR_STEREO_FILL_DEFAULT, rds: COLOR_RDS_FILL_DEFAULT };
        if (!isThemeColorEnabled()) return defaults;

        const raw = getComputedStyle(document.documentElement)
            .getPropertyValue('--color-main-bright').trim();
        const m = raw.match(/(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)/);
        if (!m) return defaults;

        const r = parseFloat(m[1]);
        const g = parseFloat(m[2]);
        const b = parseFloat(m[3]);
        return {
            stereo: `rgba(${Math.round(r*0.4)}, ${Math.round(g*0.4)}, ${Math.round(b*0.4)}, 0.45)`,
            rds:    `rgba(${r}, ${g}, ${b}, 0.30)`,
        };
    }

    function addSettingsCheckbox() {
        const groups = document.querySelectorAll('.modal-panel-content .form-group');
        if (!groups.length) return;
        if (document.getElementById('rdsActivity-theme-color')) return;

        const div = document.createElement('div');
        div.className = 'form-group';
        div.innerHTML = `
            <div class="switch flex-container flex-phone flex-phone-column flex-phone-center">
                <input type="checkbox" tabindex="0" id="rdsActivity-theme-color" aria-label="Sync Chart Colors">
                <label for="rdsActivity-theme-color" class="tooltip" data-tooltip="Match RDS and stereo chart colors to the active webserver theme."></label>
                <span class="text-smaller text-uppercase text-bold color-4 p-10">Sync Chart Colors</span>
            </div>
        `;
        groups[groups.length - 1].insertAdjacentElement('afterend', div);

        const checkbox = document.getElementById('rdsActivity-theme-color');
        checkbox.checked = isThemeColorEnabled();
        checkbox.addEventListener('change', function () {
            try { localStorage.setItem(STORAGE_KEY, this.checked); } catch (e) {}
            if (_applyThemeColors) _applyThemeColors();
        });
    }

    let _applyThemeColors = null;

    const modalObserver = new MutationObserver(() => {
        if (document.querySelector('.modal-panel-content .form-group')) {
            addSettingsCheckbox();
        }
    });
    modalObserver.observe(document.body, { childList: true, subtree: true });

    function waitForChart(cb) {
        if (window.signalChart &&
            window.signalChart.data &&
            window.signalChart.data.datasets &&
            window.signalChart.config.options.scales.x.realtime) {
            cb(window.signalChart);
        } else {
            setTimeout(() => waitForChart(cb), 200);
        }
    }

    function injectRdsIndicators() {
        document.querySelectorAll('.stereo-container').forEach((container) => {
            const prev = container.previousElementSibling;
            if (prev && prev.classList.contains('rds-indicator')) return;
            const rdsSpan = document.createElement('span');
            rdsSpan.className = 'rds-indicator opacity-half';
            rdsSpan.textContent = 'RDS';
            rdsSpan.style.cssText = [
                'font-size: 21px',
                'font-weight: bold',
                'letter-spacing: 0.5px',
                'vertical-align: middle',
                'user-select: none',
                'margin-left: 6px',
            ].join(';');
            container.insertAdjacentElement('beforebegin', rdsSpan);
        });
    }

    function updateRdsIndicators() {
        injectRdsIndicators();
        const active = typeof parsedData !== 'undefined' && parsedData && parsedData.rdsActive === true;
        document.querySelectorAll('.rds-indicator').forEach((el) => {
            el.classList.toggle('opacity-half', !active);
        });
    }

    if (SHOW_RDS_ICON) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', injectRdsIndicators);
        } else {
            injectRdsIndicators();
        }
        setInterval(updateRdsIndicators, 200);
    }

    waitForChart((chart) => {
        const themeColors = getThemeColors();

        const ds0 = chart.data.datasets[0];
        ds0.order = 3;
        ds0.pointHoverRadius = 0; // no black dot under the cursor on the outline

        function makeFillDataset(label, color, order) {
            return {
                label: label,
                borderColor: 'rgba(0,0,0,0)',
                borderWidth: 0,
                fill: { target: 'start', above: color },
                backgroundColor: 'rgba(0,0,0,0)',
                tension: 0.6,
                pointRadius: 0,
                pointHoverRadius: 0,
                spanGaps: false,
                order: order,
                data: []
            };
        }

        function findOrAdd(label, color, order) {
            let ds = chart.data.datasets.find(d => d.label === label);
            if (!ds) {
                ds = makeFillDataset(label, color, order);
                chart.data.datasets.push(ds);
            }
            return ds;
        }

        const dsStereo = SHOW_STEREO_FILL ? findOrAdd(LABEL_STEREO, themeColors.stereo, 2) : null;
        const dsRds    = findOrAdd(LABEL_RDS, themeColors.rds, SHOW_STEREO_FILL ? 1 : 2);

        function applyThemeColorsGlobal() {
            const tc = getThemeColors();
            if (dsStereo) dsStereo.fill.above = tc.stereo;
            dsRds.fill.above = tc.rds;
            chart.update('none');
        }
        _applyThemeColors = applyThemeColorsGlobal;

        // Registered always: the toggle can be switched on later without a reload
        new MutationObserver(() => {
            if (isThemeColorEnabled()) applyThemeColorsGlobal();
        }).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-theme'] });

        const realtime = chart.config.options.scales.x.realtime;
        const origOnRefresh = realtime.onRefresh;

        const MAX_POINTS = FIX_MAX_POINTS
            ? Math.max(400, Math.ceil(realtime.duration / (1000 / realtime.frameRate)))
            : 400;

        const rawBuffer = [];
        let lastFreq = null;

        realtime.onRefresh = (c) => {
            const data0 = c.data.datasets[0].data;
            const prevLast = data0[data0.length - 1];
            const savedOldest = (FIX_MAX_POINTS && data0.length >= 400 && data0.length < MAX_POINTS)
                ? data0[0] : null;

            origOnRefresh(c);

            // main.js returned early (mobile in background, no signal yet) — add nothing
            const lastPt = data0[data0.length - 1];
            if (!lastPt || lastPt === prevLast) return;

            // Undo main.js's shift at 400 points
            if (savedOldest !== null && data0[0] !== savedOldest) data0.unshift(savedOldest);
            while (data0.length > MAX_POINTS) data0.shift();

            const pd = typeof parsedData !== 'undefined' ? parsedData : null;

            if (pd && pd.freq !== lastFreq) {
                lastFreq = pd.freq;
                rawBuffer.length = 0;
            }

            if (AVG_SIZE !== null && pd && typeof pd.sig === 'number') {
                rawBuffer.push(pd.sig);
                while (rawBuffer.length > AVG_SIZE) rawBuffer.shift();
                lastPt.y = rawBuffer.reduce((sum, v) => sum + v, 0) / rawBuffer.length;
            }

            const rdsOn    = !!pd && pd.rdsActive === true;
            const stereoOn = !!pd && pd.st === true;

            // Stereo band also under RDS, so the two fills don't leave gaps
            if (dsStereo) {
                dsStereo.data.push({ x: lastPt.x, y: (stereoOn || rdsOn) ? lastPt.y : null });
                while (dsStereo.data.length > MAX_POINTS) dsStereo.data.shift();
            }

            dsRds.data.push({ x: lastPt.x, y: rdsOn ? lastPt.y : null });
            while (dsRds.data.length > MAX_POINTS) dsRds.data.shift();
        };

        chart.update('none');
        console.log('[RdsActivity] active.');
    });
})();

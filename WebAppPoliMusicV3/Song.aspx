<%@ Page Title="Canciones" Language="C#" MasterPageFile="~/Site.Master" AutoEventWireup="true" CodeBehind="Song.aspx.cs" Inherits="WebAppPoliMusicV3.Song" %>
<asp:Content ID="Content1" ContentPlaceHolderID="MainContent" runat="server">
    <style>
        .pm-page {
            --pm-ink: #16302b;
            --pm-ink-soft: #5b6f6a;
            --pm-accent: #d9480f;
            --pm-accent-dark: #b23a0a;
            --pm-line: #dfe7e4;
            --pm-tint: #f3f7f5;
            --pm-active: #fff1ea;
            color: var(--pm-ink);
            padding-bottom: 16px;
        }
        .pm-hero {
            display: flex;
            flex-wrap: wrap;
            align-items: flex-end;
            justify-content: space-between;
            gap: 20px;
            padding: 28px;
            border-radius: 14px;
            background: var(--pm-ink);
            color: #fff;
        }
        .pm-eyebrow {
            margin: 0 0 4px;
            font-size: .8rem;
            font-weight: 600;
            letter-spacing: .12em;
            text-transform: uppercase;
            color: #ffb48f;
        }
        .pm-hero h1 { margin: 0; font-size: 2.25rem; font-weight: 700; }
        .pm-summary { margin: 6px 0 0; color: #cfdcd8; }
        .pm-search { display: flex; flex-wrap: wrap; gap: 8px; flex: 1 1 340px; max-width: 520px; }
        .pm-input {
            flex: 1 1 180px;
            min-width: 0;
            max-width: none;
            padding: 10px 14px;
            border: 1px solid transparent;
            border-radius: 8px;
            color: var(--pm-ink);
        }
        .pm-btn {
            padding: 10px 16px;
            border: 1px solid var(--pm-accent);
            border-radius: 8px;
            background: var(--pm-accent);
            color: #fff;
            font-weight: 600;
            cursor: pointer;
        }
        .pm-btn:hover { background: var(--pm-accent-dark); border-color: var(--pm-accent-dark); }
        .pm-btn-ghost { background: transparent; border-color: #7f9a93; }
        .pm-btn-ghost:hover { background: rgba(255, 255, 255, .12); border-color: #fff; }
        .pm-input:focus-visible, .pm-btn:focus-visible, .pm-play:focus-visible {
            outline: 3px solid #ffb48f;
            outline-offset: 2px;
        }
        .pm-tracks {
            width: 100%;
            margin-top: 20px;
            border-collapse: collapse;
            background: #fff;
        }
        .pm-tracks th {
            padding: 10px 12px;
            border-bottom: 2px solid var(--pm-line);
            font-size: .8rem;
            letter-spacing: .06em;
            text-transform: uppercase;
            color: var(--pm-ink-soft);
        }
        .pm-tracks td { padding: 10px 12px; border-bottom: 1px solid var(--pm-line); vertical-align: middle; }
        .pm-tracks tr:hover > td { background: var(--pm-tint); }
        .pm-tracks tr.is-current > td { background: var(--pm-active); }
        .pm-col-play { width: 64px; text-align: center; }
        .pm-col-plays { width: 140px; text-align: right; font-variant-numeric: tabular-nums; }
        .pm-name { font-weight: 600; }
        .pm-note { display: none; font-size: .85rem; color: #a61e1e; }
        .is-unavailable .pm-note { display: block; }
        .is-unavailable .pm-name { color: var(--pm-ink-soft); }
        .pm-play {
            position: relative;
            width: 40px;
            height: 40px;
            border: 0;
            border-radius: 50%;
            background: var(--pm-ink);
            cursor: pointer;
        }
        .pm-play:hover { background: var(--pm-accent); }
        .pm-play::before {
            content: "";
            position: absolute;
            top: 50%;
            left: 54%;
            transform: translate(-50%, -50%);
            border-style: solid;
            border-width: 8px 0 8px 13px;
            border-color: transparent transparent transparent #fff;
        }
        .is-playing .pm-play { background: var(--pm-accent); }
        .is-playing .pm-play::before {
            left: 50%;
            width: 12px;
            height: 14px;
            border-width: 0 4px;
            border-color: #fff;
        }
        .is-unavailable .pm-play { background: #aab8b4; cursor: not-allowed; }
        .pm-tracks .pm-pager td { padding: 14px 0 0; border: 0; background: #fff; }
        .pm-pager table { margin: 0 auto; }
        .pm-tracks .pm-pager table td { padding: 0 3px; border: 0; }
        .pm-pager a, .pm-pager span {
            display: inline-block;
            min-width: 36px;
            padding: 6px 10px;
            border-radius: 8px;
            text-align: center;
            text-decoration: none;
            color: var(--pm-ink);
        }
        .pm-pager a:hover { background: var(--pm-tint); }
        .pm-pager span { background: var(--pm-ink); color: #fff; }
        .pm-empty td { padding: 40px 12px; text-align: center; color: var(--pm-ink-soft); }
        .pm-player {
            position: sticky;
            bottom: 12px;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px 20px;
            margin-top: 20px;
            padding: 12px 18px;
            border-radius: 14px;
            background: var(--pm-ink);
            color: #fff;
            box-shadow: 0 8px 24px rgba(22, 48, 43, .28);
        }
        .pm-player[hidden] { display: none; }
        .pm-now { flex: 1 1 200px; min-width: 0; }
        .pm-now small { display: block; color: #cfdcd8; }
        .pm-now strong { display: block; overflow-wrap: anywhere; }
        .pm-player audio { flex: 2 1 280px; width: 100%; min-width: 0; height: 40px; }
        @media (max-width: 575px) {
            .pm-hero { padding: 20px; }
            .pm-hero h1 { font-size: 1.75rem; }
            .pm-col-plays { width: 76px; }
            .pm-tracks th, .pm-tracks td { padding-left: 6px; padding-right: 6px; }
        }
    </style>

    <section class="pm-page">
        <header class="pm-hero">
            <div>
                <p class="pm-eyebrow">Biblioteca</p>
                <h1>Canciones</h1>
                <p class="pm-summary">
                    Hola, <asp:Label ID="lblUserName" runat="server"></asp:Label>.
                    <asp:Label ID="lblTotal" runat="server"></asp:Label>
                </p>
            </div>
            <asp:Panel ID="pnlSearch" runat="server" CssClass="pm-search" DefaultButton="btnSearch">
                <asp:TextBox ID="txtSearch" runat="server" CssClass="pm-input" ValidateRequestMode="Disabled" placeholder="Buscar por nombre..." aria-label="Buscar por nombre"></asp:TextBox>
                <asp:Button ID="btnSearch" runat="server" Text="Buscar" CssClass="pm-btn" OnClick="BtnSearch_Click" />
                <asp:Button ID="btnShowAll" runat="server" Text="Ver todas" CssClass="pm-btn pm-btn-ghost" OnClick="BtnShowAll_Click" />
            </asp:Panel>
        </header>

        <asp:GridView ID="gvSongs" runat="server" AutoGenerateColumns="False"
            CssClass="pm-tracks" GridLines="None" EmptyDataText="No se encontraron canciones."
            AllowPaging="True" PageSize="10"
            OnPageIndexChanging="GvSongs_PageIndexChanging">
            <PagerStyle CssClass="pm-pager" />
            <EmptyDataRowStyle CssClass="pm-empty" />
            <Columns>
                <asp:TemplateField HeaderStyle-CssClass="pm-col-play" ItemStyle-CssClass="pm-col-play">
                    <ItemTemplate>
                        <button type="button" class="pm-play"
                            aria-label="Reproducir <%#: Eval("SONG_NAME") %>"
                            data-id="<%# Eval("ID_SONG") %>"
                            data-name="<%#: Eval("SONG_NAME") %>"
                            data-src="<%# GetSongUrl(Eval("SONG_PATH").ToString()) %>"></button>
                    </ItemTemplate>
                </asp:TemplateField>
                <asp:TemplateField HeaderText="Nombre">
                    <ItemTemplate>
                        <span class="pm-name"><%#: Eval("SONG_NAME") %></span>
                        <span class="pm-note">Archivo no disponible</span>
                    </ItemTemplate>
                </asp:TemplateField>
                <asp:TemplateField HeaderText="Reproducciones" HeaderStyle-CssClass="pm-col-plays" ItemStyle-CssClass="pm-col-plays">
                    <ItemTemplate>
                        <span class="pm-plays"><%# Eval("PLAYS") %></span>
                    </ItemTemplate>
                </asp:TemplateField>
            </Columns>
        </asp:GridView>

        <div id="pmPlayer" class="pm-player" hidden="hidden">
            <div class="pm-now" aria-live="polite">
                <small>Reproduciendo</small>
                <strong id="pmNowName"></strong>
            </div>
            <audio id="pmAudio" controls="controls" preload="none"></audio>
        </div>
    </section>

    <script type="text/javascript">
        (function () {
            var playUrl = "<%= ResolveUrl("~/Song") %>";
            var player = document.getElementById("pmPlayer");
            var audio = document.getElementById("pmAudio");
            var nowName = document.getElementById("pmNowName");
            var table = document.getElementById("<%= gvSongs.ClientID %>");
            var currentButton = null;
            var counted = false;

            function setPlayingState(isPlaying) {
                if (!currentButton) {
                    return;
                }
                var name = currentButton.getAttribute("data-name");
                currentButton.closest("tr").classList.toggle("is-playing", isPlaying);
                currentButton.setAttribute("aria-label", (isPlaying ? "Pausar " : "Reproducir ") + name);
            }

            function selectSong(button) {
                if (currentButton) {
                    setPlayingState(false);
                    currentButton.closest("tr").classList.remove("is-current");
                }
                currentButton = button;
                counted = false;
                button.closest("tr").classList.add("is-current");
                nowName.textContent = button.getAttribute("data-name");
                player.hidden = false;
                audio.src = button.getAttribute("data-src");
            }

            // Adds one play the first time the current song really starts.
            function registerPlay(button) {
                fetch(playUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/x-www-form-urlencoded" },
                    body: "playSongId=" + encodeURIComponent(button.getAttribute("data-id"))
                }).then(function (response) {
                    return response.ok ? response.text() : "";
                }).then(function (text) {
                    if (text === "1") {
                        var plays = button.closest("tr").querySelector(".pm-plays");
                        plays.textContent = (parseInt(plays.textContent, 10) || 0) + 1;
                    }
                }).catch(function () {
                    // The counter is not critical, playback continues without it.
                });
            }

            if (table) {
                table.addEventListener("click", function (e) {
                    var button = e.target.closest(".pm-play");
                    if (!button) {
                        return;
                    }
                    if (button === currentButton && !audio.paused) {
                        audio.pause();
                        return;
                    }
                    if (button !== currentButton) {
                        selectSong(button);
                    }
                    audio.play().catch(function () {
                        // A missing file is reported by the audio error event.
                    });
                });
            }

            audio.addEventListener("playing", function () {
                setPlayingState(true);
                if (!counted) {
                    counted = true;
                    registerPlay(currentButton);
                }
            });
            audio.addEventListener("pause", function () {
                setPlayingState(false);
            });
            audio.addEventListener("ended", function () {
                setPlayingState(false);
                counted = false;
            });
            audio.addEventListener("error", function () {
                if (currentButton) {
                    var row = currentButton.closest("tr");
                    setPlayingState(false);
                    row.classList.remove("is-current");
                    row.classList.add("is-unavailable");
                    currentButton.disabled = true;
                    currentButton.setAttribute("aria-label", currentButton.getAttribute("data-name") + ": archivo no disponible");
                    player.hidden = true;
                    currentButton = null;
                }
            });
        })();
    </script>
</asp:Content>

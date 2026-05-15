(function() {
    'use strict';
    
    console.log('Amazon Music Order Player carregado!');
    
    // Função principal que força a ordem sequencial
    function forceSequentialPlay() {
        // Intercepta cliques em álbuns/tracks
        document.addEventListener('click', function(e) {
            // Detecta clique em botão de play de álbum ou track
            const playButton = e.target.closest('[data-testid="play-button"], [aria-label*="Play"], [aria-label*="play"], button[title*="Play"], button[title*="play"]');
            
            if (playButton) {
                setTimeout(() => {
                    forceAlbumOrder();
                }, 1000);
            }
        }, true);
        
        // Observa mudanças no DOM (navegação SPA)
        const observer = new MutationObserver(function(mutations) {
            if (document.querySelector('.playbackControls, [data-testid*="player"], .miniPlayer')) {
                setTimeout(forceAlbumOrder, 1500);
            }
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }
    
    // FUNÇÃO PRINCIPAL: Força reprodução sequencial
    function forceAlbumOrder() {
        console.log('Forçando ordem sequencial...');
        
        // Remove shuffle forçadamente
        try {
            // Remove classe shuffle ativa
            const player = document.querySelector('.playbackControls, [data-testid*="player"], .player, .miniPlayer');
            if (player) {
                player.classList.remove('shuffle-enabled', 'shuffle-active');
            }
            
            // Encontra lista de tracks do álbum atual
            const trackSelectors = [
                '[data-testid*="track"]',
                '.trackItem',
                '[role="row"]',
                '.playlistTrack',
                '[data-track-index]'
            ];
            
            let tracks = [];
            for (let selector of trackSelectors) {
                tracks = document.querySelectorAll(selector);
                if (tracks.length > 1) break;
            }
            
            if (tracks.length === 0) {
                // Fallback: procura qualquer lista de músicas
                tracks = document.querySelectorAll('li[data-position], [data-index], .track-row');
            }
            
            console.log('Tracks encontrados:', tracks.length);
            
            if (tracks.length > 1) {
                // Pega o track atual (tocando)
                const currentTrack = Array.from(tracks).find(track => 
                    track.querySelector('[aria-label*="playing"], .playing, .now-playing')
                );
                
                if (currentTrack) {
                    const currentIndex = Array.from(tracks).indexOf(currentTrack);
                    console.log('Track atual:', currentIndex);
                    
                    // Configura próximo track como sequencial
                    if (currentIndex + 1 < tracks.length) {
                        const nextTrack = tracks[currentIndex + 1];
                        
                        // Simula clique no próximo track
                        setTimeout(() => {
                            nextTrack.click();
                            console.log('Próximo track forçado:', currentIndex + 1);
                        }, 500);
                    }
                }
            }
            
            // Força repeat off e shuffle off via CSS/attributes
            const shuffleBtn = document.querySelector('[data-testid="shuffle"], [aria-label*="shuffle"], [title*="shuffle"]');
            if (shuffleBtn) {
                shuffleBtn.classList.remove('selected', 'active');
                shuffleBtn.setAttribute('aria-pressed', 'false');
            }
            
        } catch(e) {
            console.log('Erro ao forçar ordem:', e);
        }
    }
    
    // Hook no player API do Amazon Music
    function hookPlayerAPI() {
        const originalFetch = window.fetch;
        window.fetch = function(...args) {
            return originalFetch.apply(this, args).then(response => {
                if (args[0] && args[0].includes('shuffle')) {
                    console.log('Bloqueando request shuffle');
                    return new Promise(() => {});
                }
                return response;
            });
        };
        
        // Intercepta XMLHttpRequest
        const originalOpen = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function(method, url) {
            if (url.includes('shuffle') || url.includes('random')) {
                console.log('Bloqueando XHR shuffle');
                return;
            }
            return originalOpen.apply(this, arguments);
        };
    }
    
    // Executa imediatamente e monitora
    setTimeout(() => {
        forceSequentialPlay();
        hookPlayerAPI();
        
        // Reexecuta a cada 5s quando player estiver visível
        setInterval(() => {
            if (document.querySelector('.playbackControls, [data-testid*="player"]')) {
                forceAlbumOrder();
            }
        }, 5000);
        
    }, 2000);
    
})();

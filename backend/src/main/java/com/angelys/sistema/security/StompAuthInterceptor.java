package com.angelys.sistema.security;

import java.security.Principal;
import java.util.Set;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.stereotype.Component;

@Component
public class StompAuthInterceptor implements ChannelInterceptor {
    private final ValidadorRol validadorRol;

    public StompAuthInterceptor(ValidadorRol validadorRol) {
        this.validadorRol = validadorRol;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            return message;
        }
        if (accessor.getCommand() == StompCommand.CONNECT) {
            ValidadorRol.TokenClaims claims = validadorRol.validar(
                    accessor.getFirstNativeHeader("Authorization"), "CLIENTE", "COCINA", "CAJA", "ADMIN");
            accessor.setUser(new StompPrincipal(claims.idUsuario(), claims.rol()));
        } else if (accessor.getCommand() == StompCommand.SUBSCRIBE) {
            Principal principal = accessor.getUser();
            if (!(principal instanceof StompPrincipal usuario)) {
                throw new IllegalArgumentException("La suscripción requiere una sesión autenticada");
            }
            String destino = accessor.getDestination();
            boolean permitido = switch (destino == null ? "" : destino) {
                case "/user/queue/pedidos" -> usuario.rol().equals("CLIENTE");
                case "/topic/kds" -> Set.of("COCINA", "ADMIN").contains(usuario.rol());
                case "/topic/comprobantes" -> Set.of("CAJA", "ADMIN").contains(usuario.rol());
                case "/topic/ofertas-zero-waste" -> Set.of("CLIENTE", "COCINA", "CAJA", "ADMIN").contains(usuario.rol());
                default -> false;
            };
            if (!permitido) {
                throw new IllegalArgumentException("Destino STOMP no permitido para el rol autenticado");
            }
        } else if (accessor.getCommand() == StompCommand.SEND) {
            throw new IllegalArgumentException("Los clientes no pueden publicar eventos STOMP");
        }
        return message;
    }

    private record StompPrincipal(int idUsuario, String rol) implements Principal {
        @Override
        public String getName() {
            return Integer.toString(idUsuario);
        }
    }
}

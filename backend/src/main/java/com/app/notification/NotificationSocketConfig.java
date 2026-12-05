package com.app.notification;
import com.app.auth.AppUserRepository;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import java.time.LocalDateTime; import java.util.*; import java.util.concurrent.*;
@Configuration @EnableWebSocketnClosed(WebSocketSession s,CloseStatus status){Long id=(Long)s.getAttributes().get("userId");if(id!=null&&CLIENTS.containsKey(id))CLIENTS.get(id).remove(s);}
 public static void send(Long userId,String json){for(WebSocketSession s:CLIENTS.getOrDefault(userId,Set.of()))try{if(s.isOpen())s.sendMessage(new TextMessage(json));}catch(Exception ignored){}}
 }
}

package com.metric.platform.common.config;

import com.metric.platform.common.constants.Constants;
import com.metric.platform.common.util.IpUtil;
import com.metric.platform.common.util.JwtUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import com.metric.platform.common.service.RedisService;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final RedisService redisService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String path = request.getRequestURI();

        String token = resolveToken(request);
        if (StringUtils.hasText(token) && jwtUtil.isTokenValid(token) && "access".equals(jwtUtil.getTokenType(token))) {
            if (isTokenBlacklisted(token)) {
                log.warn("Blacklisted token used from IP: {}, path: {}", IpUtil.getClientIp(request), path);
            } else {
                Long userId = jwtUtil.getUserIdFromToken(token);
                String username = jwtUtil.getUsernameFromToken(token);
                String roleStr = jwtUtil.getRoleFromToken(token);

                List<SimpleGrantedAuthority> authorities = Arrays.stream(roleStr.split(","))
                        .filter(StringUtils::hasText)
                        .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                        .collect(Collectors.toList());

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(username, null, authorities);
                authentication.setDetails(userId);
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        } else if (StringUtils.hasText(token)) {
            log.warn("Invalid or expired token from IP: {}, path: {}", IpUtil.getClientIp(request), path);
        }
        filterChain.doFilter(request, response);
    }

    private boolean isTokenBlacklisted(String token) {
        String key = Constants.REDIS_TOKEN_BLACKLIST_PREFIX + token;
        return Boolean.TRUE.equals(redisService.hasKey(key));
    }

    private String resolveToken(HttpServletRequest request) {
        String bearerToken = request.getHeader(Constants.TOKEN_HEADER);
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith(Constants.TOKEN_PREFIX)) {
            return bearerToken.substring(Constants.TOKEN_PREFIX.length());
        }
        return null;
    }
}

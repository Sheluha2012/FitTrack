package com.fittrack.service

import io.jsonwebtoken.Jwts
import io.jsonwebtoken.security.Keys
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import java.nio.charset.StandardCharsets
import java.util.Date
import javax.crypto.SecretKey

@Service
class JwtService(

    @Value("\${app.jwt.secret}")
    private val secret: String,

    @Value("\${app.jwt.expiration}")
    private val expiration: Long

) {

    private fun getSigningKey(): SecretKey {
        return Keys.hmacShaKeyFor(
            secret.toByteArray(StandardCharsets.UTF_8)
        )
    }

    fun generateToken(email: String): String {

        val now = Date()
        val expirationDate = Date(now.time + expiration)

        return Jwts.builder()
            .subject(email)
            .issuedAt(now)
            .expiration(expirationDate)
            .signWith(getSigningKey())
            .compact()
    }

    fun extractEmail(token: String): String {
        return Jwts.parser()
            .verifyWith(getSigningKey())
            .build()
            .parseSignedClaims(token)
            .payload
            .subject
    }
}
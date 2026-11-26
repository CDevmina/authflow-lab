package io.github.cdevmina.authflowlab;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class AuthflowLabApplication {

    public static void main(String[] args) {
        SpringApplication.run(AuthflowLabApplication.class, args);
    }
}
